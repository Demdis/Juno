import { controlDbFromEnv } from '$lib/server/db/env';
import {
	deleteOrganizationRegistrationForApplicant,
	listOrganizationRegistrationsForApplicant,
	OrganizationRegistrationError
} from '$lib/server/organizations/registration';
import { requirePermanentAccountUser as requirePermanentUser } from '$lib/server/account-authorization';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	const currentUser = requirePermanentUser(locals, url.pathname);
	return {
		applications: await listOrganizationRegistrationsForApplicant(
			controlDbFromEnv(platform!.env),
			currentUser.id
		)
	};
};

export const actions: Actions = {
	delete: async ({ locals, platform, request, url }) => {
		const currentUser = requirePermanentUser(locals, url.pathname);
		const requestId = String((await request.formData()).get('requestId') ?? '');
		if (!requestId) return fail(400, { errorCode: 'missing_id' as const });

		try {
			await deleteOrganizationRegistrationForApplicant(
				controlDbFromEnv(platform!.env),
				requestId,
				currentUser.id
			);
			locals.log.set({
				organizationApplication: { id: requestId },
				outcome: { action: 'organization_registration_deleted' }
			});
		} catch (cause) {
			// Codes are translated by the page; registration messages are developer text.
			const code = cause instanceof OrganizationRegistrationError ? cause.code : null;
			return fail(400, {
				errorCode:
					code === 'forbidden'
						? ('delete_forbidden' as const)
						: code === 'request_not_pending'
							? ('delete_not_pending' as const)
							: ('delete_failed' as const)
			});
		}

		redirect(303, '/account/organization-applications');
	}
};
