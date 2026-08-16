import { createControlDb } from '$lib/server/db/control/client';
import * as m from '$lib/paraglide/messages';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	approveOrganizationRegistration,
	rejectOrganizationRegistration
} from '$lib/server/organizations/registration';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformAdminRepository(
		createControlDb(platform!.env.CONTROL_DB),
		createOrganizationDb(platform!.env.ORG_DB)
	);
	const query = url.searchParams.get('q')?.trim() ?? '';
	const status = url.searchParams.get('status')?.trim() ?? 'pending';
	const normalizedQuery = query.toLocaleLowerCase();
	const applications = await repository.listOrganizationApplications();
	return {
		query,
		status,
		applications: applications.filter(
			(application) =>
				(status === 'all' || application.status === status) &&
				(!normalizedQuery ||
					[
						application.name,
						application.slug,
						application.applicantName,
						application.applicantEmail
					]
						.join(' ')
						.toLocaleLowerCase()
						.includes(normalizedQuery))
		)
	};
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
		if (!requestId) return fail(400, { message: m.platform_admin_error_choose_application() });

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
		} catch {
			return fail(400, { message: m.platform_admin_error_approve_request() });
		}
		redirect(303, '/admin/applications');
	},

	reject: async (event) => {
		const { reviewer, requestId, decisionNote } = await actionInput(event);
		if (!requestId) return fail(400, { message: m.platform_admin_error_choose_application() });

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
		} catch {
			return fail(400, { message: m.platform_admin_error_reject_request() });
		}
		redirect(303, '/admin/applications');
	}
};
