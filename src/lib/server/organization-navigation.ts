import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import type { RequestEvent } from '@sveltejs/kit';

type OrganizationNavigationRequest = Pick<RequestEvent, 'locals' | 'platform' | 'request' | 'url'>;

/**
 * Lists the user's Better Auth organizations that have an organization-administration surface.
 * The active organization remains a navigation preference; destination routes authorize every read.
 */
export const listOrganizationAdministrationOptions = async (
	event: OrganizationNavigationRequest
) => {
	const { authorization, ambassadors } = createRequestOrganizationsContext(event);
	const organizations = await event.locals.auth.api.listOrganizations({
		headers: event.request.headers
	});
	const options = await Promise.all(
		organizations.map(async (organization) => {
			const canReadWorkspace = await authorization.has(organization.id, { workspace: ['read'] });
			const hasConversationGrant = canReadWorkspace
				? false
				: (await authorization.listGrantedConversationIds(organization.id)).length > 0;

			const hasAmbassadorAssignment =
				canReadWorkspace || hasConversationGrant
					? false
					: (await ambassadors.listAssignedConversationSummaries(organization.id)).length > 0;

			return canReadWorkspace || hasConversationGrant || hasAmbassadorAssignment
				? {
						id: organization.id,
						name: organization.name,
						slug: organization.slug,
						logo: organization.logo ?? null,
						destination: canReadWorkspace
							? `/o/${encodeURIComponent(organization.slug)}/admin`
							: `/o/${encodeURIComponent(organization.slug)}/admin/conversations`
					}
				: null;
		})
	);

	return options
		.filter((organization) => organization !== null)
		.sort((left, right) => left.name.localeCompare(right.name));
};
