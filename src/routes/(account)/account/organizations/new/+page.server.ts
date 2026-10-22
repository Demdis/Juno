import { canCreateOrganizationApplication } from '$lib/server/account-authorization';
import { controlDbFromEnv } from '$lib/server/db/env';
import {
	getBlockingOrganizationRegistrationForApplicant,
	OrganizationRegistrationError,
	submitOrganizationRegistration
} from '$lib/server/organizations/registration';
import { requirePermanentAccountUser as requirePermanentUser } from '$lib/server/account-authorization';
import { fail, redirect } from '@sveltejs/kit';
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

type SubmitErrorCode =
	| 'not_enabled'
	| 'required'
	| 'invalid_name'
	| 'invalid_slug'
	| 'slug_in_use'
	| 'blocking'
	| 'submit_failed';

const submitErrorCode = (cause: unknown): SubmitErrorCode => {
	if (!(cause instanceof OrganizationRegistrationError)) return 'submit_failed';
	switch (cause.code) {
		case 'invalid_name':
			return 'invalid_name';
		case 'invalid_slug':
			return 'invalid_slug';
		case 'organization_exists':
			return 'slug_in_use';
		case 'blocking_request_exists':
			return 'blocking';
		default:
			return 'submit_failed';
	}
};

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	const currentUser = requirePermanentUser(locals, url.pathname);
	const database = controlDbFromEnv(platform!.env);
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
		const database = controlDbFromEnv(platform!.env);
		if (!(await canCreateOrganizationApplication(locals.auth, currentUser.id))) {
			return fail(403, {
				name: '',
				slug: '',
				message: '',
				errorCode: 'not_enabled' as SubmitErrorCode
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
			return fail(400, { name, slug, message, errorCode: 'required' as SubmitErrorCode });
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
				errorCode: submitErrorCode(cause)
			});
		}

		redirect(303, '/account/organization-applications');
	}
};
