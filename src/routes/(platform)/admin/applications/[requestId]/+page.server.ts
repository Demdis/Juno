import { createControlDb } from '$lib/server/db/control/client';
import * as m from '$lib/paraglide/messages';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	approveOrganizationRegistration,
	rejectOrganizationRegistration
} from '$lib/server/organizations/registration';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformAdminRepository(
		createControlDb(platform!.env.CONTROL_DB),
		createOrganizationDb(platform!.env.ORG_DB)
	);
	const application = await repository.getOrganizationApplication(params.requestId);
	if (!application) error(404, m.platform_admin_error_request_not_found());
	return { application };
};

const input = async (event: Parameters<Actions[string]>[0]) => ({
	reviewer: requirePlatformAdministrator(
		event.locals.user,
		event.platform?.env,
		event.url.pathname
	),
	decisionNote: String((await event.request.formData()).get('decisionNote') ?? '').trim()
});

export const actions: Actions = {
	approve: async (event) => {
		const { reviewer, decisionNote } = await input(event);
		try {
			const organizationId = await approveOrganizationRegistration(
				event.locals.auth,
				createControlDb(event.platform!.env.CONTROL_DB),
				createOrganizationDb(event.platform!.env.ORG_DB),
				{ requestId: event.params.requestId, reviewerUserId: reviewer.id, decisionNote }
			);
			event.locals.log.set({
				organization: { id: organizationId },
				organizationApplication: { id: event.params.requestId },
				outcome: { action: 'organization_registration_approved' }
			});
		} catch {
			return fail(400, { message: m.platform_admin_error_approve_request() });
		}
		redirect(303, event.url.pathname);
	},
	reject: async (event) => {
		const { reviewer, decisionNote } = await input(event);
		try {
			await rejectOrganizationRegistration(
				event.locals.auth,
				createControlDb(event.platform!.env.CONTROL_DB),
				{ requestId: event.params.requestId, reviewerUserId: reviewer.id, decisionNote }
			);
			event.locals.log.set({
				organizationApplication: { id: event.params.requestId },
				outcome: { action: 'organization_registration_rejected' }
			});
		} catch {
			return fail(400, { message: m.platform_admin_error_reject_request() });
		}
		redirect(303, event.url.pathname);
	}
};
