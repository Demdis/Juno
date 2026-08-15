import { createControlDb } from '$lib/server/db/control/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	approveOrganizationRegistration,
	OrganizationRegistrationError,
	rejectOrganizationRegistration
} from '$lib/server/organizations/registration';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform }) => {
	const repository = createPlatformAdminRepository(createControlDb(platform!.env.CONTROL_DB));
	return { applications: await repository.listOrganizationApplications() };
};

const actionInput = async (event: Parameters<Actions[string]>[0]) => {
	const reviewer = requirePlatformAdministrator(
		event.locals.user,
		event.platform?.env,
		event.url.pathname
	);
	const formData = await event.request.formData();
	return {
		reviewer,
		requestId: String(formData.get('requestId') ?? '').trim(),
		decisionNote: String(formData.get('decisionNote') ?? '').trim()
	};
};

export const actions: Actions = {
	approve: async (event) => {
		const { reviewer, requestId, decisionNote } = await actionInput(event);
		if (!requestId) return fail(400, { message: 'Choose an application.' });

		try {
			const organizationId = await approveOrganizationRegistration(
				event.locals.auth,
				createControlDb(event.platform!.env.CONTROL_DB),
				createOrganizationDb(event.platform!.env.ORG_DB),
				{ requestId, reviewerUserId: reviewer.id, decisionNote }
			);
			event.locals.log.set({
				organization: { id: organizationId },
				organizationApplication: { id: requestId },
				outcome: { action: 'organization_registration_approved' }
			});
		} catch (error) {
			return fail(400, {
				message:
					error instanceof OrganizationRegistrationError
						? error.message
						: 'Unable to approve the application.'
			});
		}
		redirect(303, '/admin/applications');
	},

	reject: async (event) => {
		const { reviewer, requestId, decisionNote } = await actionInput(event);
		if (!requestId) return fail(400, { message: 'Choose an application.' });

		try {
			await rejectOrganizationRegistration(
				event.locals.auth,
				createControlDb(event.platform!.env.CONTROL_DB),
				{ requestId, reviewerUserId: reviewer.id, decisionNote }
			);
			event.locals.log.set({
				organizationApplication: { id: requestId },
				outcome: { action: 'organization_registration_rejected' }
			});
		} catch (error) {
			return fail(400, {
				message:
					error instanceof OrganizationRegistrationError
						? error.message
						: 'Unable to reject the application.'
			});
		}
		redirect(303, '/admin/applications');
	}
};
