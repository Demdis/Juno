import * as m from '$lib/paraglide/messages';
import { listOrganizationAdministrationOptions } from '$lib/server/organization-navigation';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);

	const summary = await repository.getOverview(organization.id);
	return {
		summary: {
			...summary,
			currentConversations: summary.currentConversations.map((conversation) => ({
				...conversation,
				updatedAt: conversation.updatedAt.toISOString()
			}))
		}
	};
};

export const actions: Actions = {
	switchOrganization: async (event) => {
		const formData = await event.request.formData();
		const organizationId = String(formData.get('organizationId') ?? '').trim();
		if (!organizationId || organizationId.length > 256) {
			error(400, m.organization_admin_switch_required());
		}

		const organizations = await listOrganizationAdministrationOptions(event);
		const selectedOrganization = organizations.find(
			(organization) => organization.id === organizationId
		);
		if (!selectedOrganization) error(403, m.organization_admin_switch_access_required());

		const activeOrganization = await event.locals.auth.api.setActiveOrganization({
			headers: event.request.headers,
			body: { organizationId: selectedOrganization.id }
		});
		if (!activeOrganization) error(400, m.organization_admin_switch_failed());

		redirect(303, `/o/${encodeURIComponent(activeOrganization.slug)}/admin`);
	}
};
