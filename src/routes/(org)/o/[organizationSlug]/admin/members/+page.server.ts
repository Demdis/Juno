import * as m from '$lib/paraglide/messages';
import type { OrganizationAssignableRole } from '$lib/server/auth-permissions';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { createRequestOrganizationInvitations } from '$lib/server/repositories/organization-invitations';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const assignableRoles = [
	'admin',
	'moderator',
	'viewer',
	'participant'
] as const satisfies readonly OrganizationAssignableRole[];

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	const members = await createRequestOrganizationsRepository(event).listMembers(organization.id);
	return {
		invitations: await (
			await createRequestOrganizationInvitations(event, event.params.organizationSlug)
		).list(),
		members: members.map((member) => ({
			...member,
			createdAt: member.createdAt.toISOString()
		}))
	};
};

export const actions: Actions = {
	updateRole: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization)
			return fail(404, { message: m.organization_admin_settings_organization_not_found() });
		const formData = await event.request.formData();
		const memberId = String(formData.get('memberId') ?? '').trim();
		const role = String(formData.get('role') ?? '').trim();
		if (!memberId || !assignableRoles.includes(role as OrganizationAssignableRole)) {
			return fail(400, { message: m.organization_admin_member_invalid() });
		}

		const result = await repository.updateMemberRole({
			organizationId: organization.id,
			memberId,
			role: role as OrganizationAssignableRole
		});
		if (result.status === 'not-found')
			return fail(404, { message: m.organization_admin_member_not_found() });
		if (result.status === 'owner')
			return fail(400, { message: m.organization_admin_member_owner_locked() });
		if (result.status === 'self')
			return fail(400, { message: m.organization_admin_member_self_locked() });

		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: { action: 'member_role_updated', memberId, role }
		});
		return { success: true };
	}
};
