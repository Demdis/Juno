import { requirePermanentAccountUser } from '$lib/server/account-authorization';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import type { RequestEvent } from '@sveltejs/kit';

type AccountOrganizationRequest = Pick<RequestEvent, 'locals' | 'platform' | 'request' | 'url'>;

/** Membership discovery is broader than administration navigation; never infer access from membership. */
export const listAccountOrganizations = async (event: AccountOrganizationRequest) => {
	requirePermanentAccountUser(event.locals, event.url.pathname);
	const organizations = await event.locals.auth.api.listOrganizations({
		headers: event.request.headers
	});
	if (organizations.length === 0) return [];

	const { authorization, ambassadors } = createRequestOrganizationsContext(event);
	const memberships = await Promise.all(
		organizations.map(async (organization) => {
			const canReadWorkspace = await authorization.has(organization.id, { workspace: ['read'] });
			const hasConversationGrant = canReadWorkspace
				? false
				: (await authorization.listGrantedConversationIds(organization.id)).length > 0;
			const hasAmbassadorAssignment =
				canReadWorkspace || hasConversationGrant
					? false
					: (await ambassadors.listAssignedConversationSummaries(organization.id)).length > 0;
			// Assignments discover their own ambassador pages, not generic conversation rights.
			const destination = canReadWorkspace
				? (`/o/${encodeURIComponent(organization.slug)}/admin` as const)
				: hasConversationGrant || hasAmbassadorAssignment
					? (`/o/${encodeURIComponent(organization.slug)}/admin/conversations` as const)
					: null;

			return {
				id: organization.id,
				name: organization.name,
				destination
			};
		})
	);
	return memberships.sort((left, right) => left.name.localeCompare(right.name));
};
