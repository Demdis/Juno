import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const requireOrganizationUpdate = async (event: RequestEvent<{ organizationSlug: string }>) => {
	const context = createRequestOrganizationsContext(event);
	const organization = await context.repository.findOrganizationBySlug(
		event.params.organizationSlug
	);
	if (!organization) error(404, m.organization_admin_organization_not_found());
	await context.authorization.require(organization.id, { organization: ['update'] });
	return organization;
};

/** Historical policies and hosts remain stored for legacy iframes, not editable setup. */
export const load: PageServerLoad = async (event) => {
	const organization = await requireOrganizationUpdate(event);
	redirect(303, `/o/${encodeURIComponent(organization.slug)}/admin/settings`);
};

const retired = async (event: RequestEvent<{ organizationSlug: string }>) => {
	await requireOrganizationUpdate(event);
	// A failure reruns load for native forms, whose redirect would replace the 410.
	error(410, m.conversation_admin_distribution_retired_description());
};

export const actions: Actions = {
	updatePolicy: retired,
	createHost: retired,
	updateHost: retired,
	setHostStatus: retired
};
