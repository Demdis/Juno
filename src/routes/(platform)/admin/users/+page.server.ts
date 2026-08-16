import { createControlDb } from '$lib/server/db/control/client';
import * as m from '$lib/paraglide/messages';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import type { PlatformRole } from '$lib/server/platform-permissions';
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
	const normalizedQuery = query.toLocaleLowerCase();
	const users = await repository.listUsers();

	return {
		query,
		users: normalizedQuery
			? users.filter((currentUser) =>
					[
						currentUser.name,
						currentUser.email,
						...currentUser.memberships.map((item) => item.organizationName)
					]
						.join(' ')
						.toLocaleLowerCase()
						.includes(normalizedQuery)
				)
			: users
	};
};

const actionContext = (event: Parameters<Actions[string]>[0]) => {
	const actor = requirePlatformAdministrator(
		event.locals.user,
		event.platform?.env,
		event.url.pathname
	);
	const repository = createPlatformAdminRepository(
		createControlDb(event.platform!.env.CONTROL_DB),
		createOrganizationDb(event.platform!.env.ORG_DB)
	);

	return { actor, repository };
};

const targetUserId = async (request: Request) =>
	String((await request.formData()).get('userId') ?? '').trim();

const platformRoleNames = ['user', 'organizationApplicant', 'platformAdmin'] as const;

const parsePlatformRoles = (value: string | null | undefined): PlatformRole[] => {
	const roles =
		value
			?.split(',')
			.filter((role): role is PlatformRole => platformRoleNames.includes(role as PlatformRole)) ??
		[];
	return roles.length ? roles : ['user'];
};

export const actions: Actions = {
	setRole: async (event) => {
		const { actor, repository } = actionContext(event);
		const formData = await event.request.formData();
		const userId = String(formData.get('userId') ?? '').trim();
		const role = String(formData.get('role') ?? '');

		if (!userId || !['user', 'platformAdmin'].includes(role)) {
			return fail(400, { message: m.platform_admin_error_choose_user_role() });
		}
		if (userId === (await repository.getRootAdministratorUserId())) {
			return fail(400, { message: m.platform_admin_error_root_role_change() });
		}

		try {
			const currentRoles = parsePlatformRoles(await repository.getUserPlatformRole(userId));
			const nextRoles = [
				...currentRoles.filter((currentRole) => !['user', 'platformAdmin'].includes(currentRole)),
				role as 'user' | 'platformAdmin'
			];
			await event.locals.auth.api.setRole({
				headers: event.request.headers,
				body: { userId, role: nextRoles }
			});
			await repository.recordUserAction(actor.id, 'platform.user.role_changed', userId, { role });
		} catch {
			return fail(400, { message: m.platform_admin_error_update_platform_role() });
		}

		redirect(303, '/admin/users');
	},

	setOrganizationApplicationAccess: async (event) => {
		const { actor, repository } = actionContext(event);
		const formData = await event.request.formData();
		const userId = String(formData.get('userId') ?? '').trim();
		const enabled = formData.get('enabled') === 'true';
		if (!userId) return fail(400, { message: m.platform_admin_error_choose_user_role() });

		try {
			const currentRoles = parsePlatformRoles(await repository.getUserPlatformRole(userId));
			const nextRoles: PlatformRole[] = currentRoles.filter(
				(role) => role !== 'organizationApplicant'
			);
			if (enabled) nextRoles.push('organizationApplicant');
			await event.locals.auth.api.setRole({
				headers: event.request.headers,
				body: { userId, role: nextRoles.length ? nextRoles : ['user'] }
			});
			await repository.recordUserAction(
				actor.id,
				'platform.user.organization_application_access_changed',
				userId,
				{ enabled }
			);
		} catch {
			return fail(400, { message: m.platform_admin_error_update_request_access() });
		}

		redirect(303, '/admin/users');
	},

	ban: async (event) => {
		const { actor, repository } = actionContext(event);
		const formData = await event.request.formData();
		const userId = String(formData.get('userId') ?? '').trim();
		const banReason = String(formData.get('banReason') ?? '').trim();

		if (!userId) return fail(400, { message: m.platform_admin_error_choose_member() });
		if (userId === actor.id) return fail(400, { message: m.platform_admin_error_disable_self() });
		if (userId === (await repository.getRootAdministratorUserId())) {
			return fail(400, { message: m.platform_admin_error_disable_root() });
		}

		try {
			await event.locals.auth.api.banUser({
				headers: event.request.headers,
				body: { userId, banReason: banReason || undefined }
			});
			await repository.recordUserAction(actor.id, 'platform.user.banned', userId, {
				reason: banReason || undefined
			});
		} catch {
			return fail(400, { message: m.platform_admin_error_update_account_access() });
		}

		redirect(303, '/admin/users');
	},

	unban: async (event) => {
		const { actor, repository } = actionContext(event);
		const userId = await targetUserId(event.request);

		if (!userId) return fail(400, { message: m.platform_admin_error_choose_member() });

		try {
			await event.locals.auth.api.unbanUser({
				headers: event.request.headers,
				body: { userId }
			});
			await repository.recordUserAction(actor.id, 'platform.user.unbanned', userId);
		} catch {
			return fail(400, { message: m.platform_admin_error_update_account_access() });
		}

		redirect(303, '/admin/users');
	}
};
