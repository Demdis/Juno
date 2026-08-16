import { createControlDb } from '$lib/server/db/control/client';
import * as m from '$lib/paraglide/messages';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import type { PlatformRole } from '$lib/server/platform-permissions';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const platformRoleNames = ['user', 'organizationApplicant', 'platformAdmin'] as const;
const parsePlatformRoles = (value: string | null | undefined): PlatformRole[] => {
	const roles = value
		?.split(',')
		.filter((role): role is PlatformRole => platformRoleNames.includes(role as PlatformRole));
	return roles?.length ? roles : ['user'];
};

const context = (event: Parameters<Actions[string]>[0]) => ({
	actor: requirePlatformAdministrator(event.locals.user, event.platform?.env, event.url.pathname),
	repository: createPlatformAdminRepository(
		createControlDb(event.platform!.env.CONTROL_DB),
		createOrganizationDb(event.platform!.env.ORG_DB)
	)
});

export const load: PageServerLoad = async ({ locals, params, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformAdminRepository(
		createControlDb(platform!.env.CONTROL_DB),
		createOrganizationDb(platform!.env.ORG_DB)
	);
	const currentUser = await repository.getUser(params.userId);
	if (!currentUser) error(404, m.platform_admin_error_user_not_found());
	return { user: currentUser };
};

export const actions: Actions = {
	setRole: async (event) => {
		const { actor, repository } = context(event);
		const role = String((await event.request.formData()).get('role') ?? '');
		if (!['user', 'platformAdmin'].includes(role))
			return fail(400, { message: m.platform_admin_error_choose_platform_role() });
		if (event.params.userId === (await repository.getRootAdministratorUserId())) {
			return fail(400, { message: m.platform_admin_error_root_role_change() });
		}
		const currentRoles = parsePlatformRoles(
			await repository.getUserPlatformRole(event.params.userId)
		);
		const nextRoles = [
			...currentRoles.filter((currentRole) => !['user', 'platformAdmin'].includes(currentRole)),
			role as 'user' | 'platformAdmin'
		];
		try {
			await event.locals.auth.api.setRole({
				headers: event.request.headers,
				body: { userId: event.params.userId, role: nextRoles }
			});
			await repository.recordUserAction(
				actor.id,
				'platform.user.role_changed',
				event.params.userId,
				{ role }
			);
		} catch {
			return fail(400, { message: m.platform_admin_error_update_platform_role() });
		}
		redirect(303, event.url.pathname);
	},
	setApplicationAccess: async (event) => {
		const { actor, repository } = context(event);
		const enabled = (await event.request.formData()).get('enabled') === 'true';
		const currentRoles = parsePlatformRoles(
			await repository.getUserPlatformRole(event.params.userId)
		);
		const nextRoles: PlatformRole[] = currentRoles.filter(
			(role) => role !== 'organizationApplicant'
		);
		if (enabled) nextRoles.push('organizationApplicant');
		try {
			await event.locals.auth.api.setRole({
				headers: event.request.headers,
				body: { userId: event.params.userId, role: nextRoles.length ? nextRoles : ['user'] }
			});
			await repository.recordUserAction(
				actor.id,
				'platform.user.organization_application_access_changed',
				event.params.userId,
				{ enabled }
			);
		} catch {
			return fail(400, { message: m.platform_admin_error_update_request_access() });
		}
		redirect(303, event.url.pathname);
	},
	setBan: async (event) => {
		const { actor, repository } = context(event);
		const shouldBan = (await event.request.formData()).get('banned') === 'true';
		if (event.params.userId === actor.id && shouldBan)
			return fail(400, { message: m.platform_admin_error_disable_self() });
		if (event.params.userId === (await repository.getRootAdministratorUserId()) && shouldBan)
			return fail(400, { message: m.platform_admin_error_disable_root() });
		try {
			if (shouldBan) {
				await event.locals.auth.api.banUser({
					headers: event.request.headers,
					body: { userId: event.params.userId, banReason: m.platform_admin_ban_reason() }
				});
				await repository.recordUserAction(actor.id, 'platform.user.banned', event.params.userId);
			} else {
				await event.locals.auth.api.unbanUser({
					headers: event.request.headers,
					body: { userId: event.params.userId }
				});
				await repository.recordUserAction(actor.id, 'platform.user.unbanned', event.params.userId);
			}
		} catch {
			return fail(400, { message: m.platform_admin_error_update_account_access() });
		}
		redirect(303, event.url.pathname);
	}
};
