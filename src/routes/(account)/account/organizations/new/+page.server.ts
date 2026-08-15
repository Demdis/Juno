import { canCreateOrganizationApplication } from '$lib/server/account-authorization';
import { createControlDb } from '$lib/server/db/control/client';
import {
	getBlockingOrganizationRegistrationForApplicant,
	OrganizationRegistrationError,
	submitOrganizationRegistration
} from '$lib/server/organizations/registration';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const getGeneratedLogo = (formData: FormData) => {
	if (formData.get('logoAction') !== 'generated') return undefined;

	const value = String(formData.get('logoGeneratedUrl') ?? '');
	try {
		const url = new URL(value);
		return url.protocol === 'https:' && url.hostname === 'api.dicebear.com' ? url.href : undefined;
	} catch {
		return undefined;
	}
};

const requirePermanentUser = (locals: App.Locals, pathname: string) => {
	if (!locals.user) redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
	if (locals.user.isAnonymous) error(403, 'A permanent account is required.');
	return locals.user;
};

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	const currentUser = requirePermanentUser(locals, url.pathname);
	const database = createControlDb(platform!.env.CONTROL_DB);
	const mayCreateOrganizationApplication = await canCreateOrganizationApplication(
		locals.auth,
		currentUser.id
	);
	return {
		contactEmail: currentUser.email,
		canCreateOrganizationApplication: mayCreateOrganizationApplication,
		blockingApplication: mayCreateOrganizationApplication
			? await getBlockingOrganizationRegistrationForApplicant(database, currentUser.id)
			: null
	};
};

export const actions: Actions = {
	default: async ({ locals, platform, request, url }) => {
		const currentUser = requirePermanentUser(locals, url.pathname);
		const database = createControlDb(platform!.env.CONTROL_DB);
		if (!(await canCreateOrganizationApplication(locals.auth, currentUser.id))) {
			return fail(403, {
				name: '',
				slug: '',
				message: '',
				error: 'Organization applications are not enabled for your account.'
			});
		}

		const formData = await request.formData();
		const name = String(formData.get('name') ?? '').trim();
		const slug = String(formData.get('slug') ?? '')
			.trim()
			.toLowerCase();
		const message = String(formData.get('message') ?? '').trim();
		const logo = getGeneratedLogo(formData);

		if (!name || !slug) {
			return fail(400, { name, slug, message, error: 'Enter a name and URL slug.' });
		}

		try {
			const application = await submitOrganizationRegistration(database, {
				applicantUserId: currentUser.id,
				proposedName: name,
				proposedSlug: slug,
				contactEmail: currentUser.email,
				message,
				logo
			});
			locals.log.set({
				organizationApplication: { id: application.id, slug },
				outcome: { action: 'organization_registration_submitted' }
			});
		} catch (cause) {
			return fail(400, {
				name,
				slug,
				message,
				error:
					cause instanceof OrganizationRegistrationError
						? cause.message
						: 'Unable to submit the organization application.'
			});
		}

		redirect(303, '/account/organization-applications');
	}
};
