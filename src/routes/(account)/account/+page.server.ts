import { createControlDb } from '$lib/server/db/control/client';
import { regenerateUserAvatarSeed } from '$lib/server/user-avatar';
import { error, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';

const requirePermanentUser = (locals: App.Locals, pathname: string) => {
	if (!locals.user) redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
	if (locals.user.isAnonymous) error(403, 'A permanent account is required.');
	return locals.user;
};

export const actions: Actions = {
	regenerateAvatar: async ({ locals, platform, url }) => {
		const currentUser = requirePermanentUser(locals, url.pathname);
		await regenerateUserAvatarSeed(createControlDb(platform!.env.CONTROL_DB), currentUser.id);
		locals.log.set({ outcome: { action: 'user_avatar_seed_regenerated' } });
		redirect(303, '/account');
	}
};
