import * as m from '$lib/paraglide/messages';
import { listOrganizationAdministrationOptions } from '$lib/server/organization-navigation';
import { isPlatformAdministrator } from '$lib/server/platform-authorization';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const { authorization, repository } = createRequestOrganizationsContext(event);
	const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
	if (!organization) error(404, m.organization_admin_organization_not_found());

	const currentUser = authorization.user;
	const [membership, permissionEntries, availableOrganizations] = await Promise.all([
		repository.findMembership(organization.id, currentUser.id),
		Promise.all([
			authorization.has(organization.id, { workspace: ['read'] }),
			authorization.has(organization.id, { memberDirectory: ['manage'] }),
			authorization.has(organization.id, { organization: ['update'] }),
			authorization.has(organization.id, { conversation: ['create'] }),
			authorization.has(organization.id, { conversation: ['update'] }),
			authorization.has(organization.id, { flow: ['manage'] }),
			authorization.has(organization.id, { statement: ['moderate'] }),
			authorization.has(organization.id, { report: ['read'] }),
			authorization.has(organization.id, { source: ['read'] }),
			authorization.has(organization.id, { source: ['edit'] })
		]),
		listOrganizationAdministrationOptions(event)
	]);
	if (!membership) error(403, m.organization_admin_membership_required());
	const [
		canReadWorkspace,
		canManageMembers,
		canUpdateOrganization,
		canCreateConversation,
		canUpdateConversation,
		canManageFlow,
		canModerate,
		canReadReports,
		canReadSources,
		canEditSources
	] = permissionEntries;

	return {
		organization,
		availableOrganizations,
		membership,
		permissions: {
			canReadWorkspace,
			canManageMembers,
			canUpdateOrganization,
			canCreateConversation,
			canUpdateConversation,
			canManageFlow,
			canModerate,
			canReadReports,
			canReadSources,
			canEditSources
		},
		currentUser: {
			id: currentUser.id,
			name: currentUser.name,
			email: currentUser.email,
			image: currentUser.image ?? null,
			avatarSeed: currentUser.avatarSeed ?? null
		},
		isPlatformAdministrator: isPlatformAdministrator(currentUser, event.platform?.env)
	};
};
