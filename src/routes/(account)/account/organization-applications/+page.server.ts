import { createControlDb } from '$lib/server/db/control/client';
import {
	deleteOrganizationRegistrationForApplicant,
	listOrganizationRegistrationsForApplicant,
	OrganizationRegistrationError
} from '$lib/server/organizations/registration';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const requirePermanentUser = (locals: App.Locals, pathname: string) => {
	if (!locals.user) redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
	if (locals.user.isAnonymous) error(403, 'A permanent account is required.');
	return locals.user;
};

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	const currentUser = requirePermanentUser(locals, url.pathname);
	return {
		applications: await listOrganizationRegistrationsForApplicant(
			createControlDb(platform!.env.CONTROL_DB),
			currentUser.id
		)
	};
};

export const actions: Actions = {
	delete: async ({ locals, platform, request, url }) => {
		const currentUser = requirePermanentUser(locals, url.pathname);
		const requestId = String((await request.formData()).get('requestId') ?? '');
		if (!requestId) return fail(400, { error: 'Application ID is required.' });

		try {
			await deleteOrganizationRegistrationForApplicant(
				createControlDb(platform!.env.CONTROL_DB),
				requestId,
				currentUser.id
			);
			locals.log.set({
				organizationApplication: { id: requestId },
				outcome: { action: 'organization_registration_deleted' }
			});
		} catch (cause) {
			return fail(400, {
				error:
					cause instanceof OrganizationRegistrationError
						? cause.message
						: 'Unable to delete the application.'
			});
		}

		redirect(303, '/account/organization-applications');
	}
};
