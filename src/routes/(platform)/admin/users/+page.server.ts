import { createControlDb } from '$lib/server/db/control/client';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform }) => {
	const repository = createPlatformAdminRepository(createControlDb(platform!.env.CONTROL_DB));

	return { users: await repository.listUsers() };
};

const actionContext = (event: Parameters<Actions[string]>[0]) => {
	const actor = requirePlatformAdministrator(
		event.locals.user,
		event.platform?.env,
		event.url.pathname
	);
	const repository = createPlatformAdminRepository(createControlDb(event.platform!.env.CONTROL_DB));

	return { actor, repository };
};

const targetUserId = async (request: Request) =>
	String((await request.formData()).get('userId') ?? '').trim();

export const actions: Actions = {
	setRole: async (event) => {
		const { actor, repository } = actionContext(event);
		const formData = await event.request.formData();
		const userId = String(formData.get('userId') ?? '').trim();
		const role = String(formData.get('role') ?? '');

		if (!userId || !['user', 'platformAdmin'].includes(role)) {
			return fail(400, { message: 'Choose a valid user and platform role.' });
		}
		if (userId === (await repository.getRootAdministratorUserId())) {
			return fail(400, { message: 'The root administrator role cannot be changed.' });
		}

		try {
			await event.locals.auth.api.setRole({
				headers: event.request.headers,
				body: { userId, role: role as 'user' | 'platformAdmin' }
			});
			await repository.recordUserAction(actor.id, 'platform.user.role_changed', userId, { role });
		} catch {
			return fail(400, { message: 'Unable to update that platform role.' });
		}

		redirect(303, '/admin/users');
	},

	ban: async (event) => {
		const { actor, repository } = actionContext(event);
		const formData = await event.request.formData();
		const userId = String(formData.get('userId') ?? '').trim();
		const banReason = String(formData.get('banReason') ?? '').trim();

		if (!userId) return fail(400, { message: 'Choose a user to ban.' });
		if (userId === actor.id) return fail(400, { message: 'You cannot ban your own account.' });
		if (userId === (await repository.getRootAdministratorUserId())) {
			return fail(400, { message: 'The root administrator cannot be banned.' });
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
			return fail(400, { message: 'Unable to ban that user.' });
		}

		redirect(303, '/admin/users');
	},

	unban: async (event) => {
		const { actor, repository } = actionContext(event);
		const userId = await targetUserId(event.request);

		if (!userId) return fail(400, { message: 'Choose a user to unban.' });

		try {
			await event.locals.auth.api.unbanUser({
				headers: event.request.headers,
				body: { userId }
			});
			await repository.recordUserAction(actor.id, 'platform.user.unbanned', userId);
		} catch {
			return fail(400, { message: 'Unable to unban that user.' });
		}

		redirect(303, '/admin/users');
	}
};
