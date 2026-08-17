import type { OrganizationPlatformAssignableRole } from '$lib/server/auth-permissions';
import { createControlDb } from '$lib/server/db/control/client';
import * as m from '$lib/paraglide/messages';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const roles = [
	'owner',
	'admin',
	'moderator',
	'viewer',
	'participant'
] as const satisfies readonly OrganizationPlatformAssignableRole[];
const getContext = async (event: Parameters<Actions[string]>[0]) => {
	const actor = requirePlatformAdministrator(
		event.locals.user,
		event.platform?.env,
		event.url.pathname
	);
	const repository = createPlatformAdminRepository(
		createControlDb(event.platform!.env.CONTROL_DB),
		createOrganizationDb(event.platform!.env.ORG_DB)
	);
	const organization = await repository.getOrganizationBySlug(event.params.organizationSlug);
	if (!organization) error(404, m.platform_admin_error_organization_not_found());
	return { actor, repository, organization };
};

export const load: PageServerLoad = async ({ locals, params, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformAdminRepository(
		createControlDb(platform!.env.CONTROL_DB),
		createOrganizationDb(platform!.env.ORG_DB)
	);
	const organization = await repository.getOrganizationBySlug(params.organizationSlug);
	if (!organization) error(404, m.platform_admin_error_organization_not_found());
	return {
		organization,
		candidates: await repository.listOrganizationMemberCandidates(organization.id)
	};
};

export const actions: Actions = {
	add: async (event) => {
		const { actor, repository, organization } = await getContext(event);
		const formData = await event.request.formData();
		const userId = String(formData.get('userId') ?? '').trim();
		const role = String(formData.get('role') ?? '').trim();
		if (!userId || !roles.includes(role as (typeof roles)[number]))
			return fail(400, { message: m.platform_admin_error_choose_user_role() });
		try {
			const created = await event.locals.auth.api.addMember({
				body: { userId, organizationId: organization.id, role: role as (typeof roles)[number] }
			});
			await repository.recordAction(
				actor.id,
				'platform.organization.member_added',
				'member',
				created.id,
				{ organizationId: organization.id, userId, role }
			);
		} catch {
			return fail(400, { message: m.platform_admin_error_add_member() });
		}
		redirect(303, event.url.pathname);
	},
	updateRole: async (event) => {
		const { actor, repository, organization } = await getContext(event);
		const formData = await event.request.formData();
		const memberId = String(formData.get('memberId') ?? '').trim();
		const role = String(formData.get('role') ?? '').trim();
		if (!memberId || !roles.includes(role as (typeof roles)[number]))
			return fail(400, { message: m.platform_admin_error_choose_member_role() });
		const result = await repository.updateOrganizationMemberRole(
			organization.id,
			memberId,
			role as (typeof roles)[number],
			actor.id
		);
		if (result === 'not-found')
			return fail(404, { message: m.platform_admin_error_member_not_found() });
		if (result === 'owner')
			return fail(400, { message: m.platform_admin_error_owner_role_change() });
		await repository.recordAction(
			actor.id,
			'platform.organization.member_role_changed',
			'member',
			memberId,
			{ organizationId: organization.id, role }
		);
		redirect(303, event.url.pathname);
	},
	remove: async (event) => {
		const { actor, repository, organization } = await getContext(event);
		const memberId = String((await event.request.formData()).get('memberId') ?? '').trim();
		if (!memberId) return fail(400, { message: m.platform_admin_error_choose_member() });
		const result = await repository.removeOrganizationMember(organization.id, memberId);
		if (result === 'not-found')
			return fail(404, { message: m.platform_admin_error_member_not_found() });
		if (result === 'owner') return fail(400, { message: m.platform_admin_error_owner_remove() });
		await repository.recordAction(
			actor.id,
			'platform.organization.member_removed',
			'member',
			memberId,
			{ organizationId: organization.id }
		);
		redirect(303, event.url.pathname);
	}
};
