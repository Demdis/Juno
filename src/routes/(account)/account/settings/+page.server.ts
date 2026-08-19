import { requirePermanentAccountUser } from '$lib/server/account-authorization';
import { createControlDb } from '$lib/server/db/control/client';
import { createAvatarSeed } from '$lib/avatar/seed';
import {
	detectUserAvatarContentType,
	getManagedUserAvatarKey,
	isAvatarSeed,
	updateUserProfile,
	USER_AVATAR_MAX_BYTES,
	USER_AVATAR_NAME_MAX_LENGTH,
	userAvatarObjectKey,
	userAvatarPath
} from '$lib/server/user-avatar';
import { error, fail } from '@sveltejs/kit';
import type { Actions } from './$types';

const validAvatarActions = new Set(['keep', 'upload', 'delete', 'regenerate']);

export const actions: Actions = {
	default: async (event) => {
		const currentUser = requirePermanentAccountUser(event.locals, event.url.pathname);
		if (!event.platform) error(503, 'Cloudflare storage bindings are unavailable.');

		const formData = await event.request.formData();
		const name = String(formData.get('name') ?? '').trim();
		if (!name) return fail(400, { error: 'name-required' as const, name });
		if (name.length > USER_AVATAR_NAME_MAX_LENGTH) {
			return fail(400, { error: 'name-too-long' as const, name });
		}

		const avatarAction = String(formData.get('avatarAction') ?? 'keep');
		if (!validAvatarActions.has(avatarAction)) {
			return fail(400, { error: 'avatar-action-invalid' as const, name });
		}

		let image = currentUser.image ?? null;
		let avatarSeed: string | undefined;
		let uploadedKey: string | null = null;

		if (avatarAction === 'delete' || avatarAction === 'regenerate') {
			image = null;
		}

		if (avatarAction === 'regenerate') {
			const submittedSeed = String(formData.get('avatarSeed') ?? '').trim();
			avatarSeed = isAvatarSeed(submittedSeed) ? submittedSeed : createAvatarSeed();
		}

		if (avatarAction === 'upload') {
			const file = formData.get('avatar');
			if (!(file instanceof File) || file.size === 0) {
				return fail(400, { error: 'avatar-required' as const, name });
			}
			if (file.size > USER_AVATAR_MAX_BYTES) {
				return fail(400, { error: 'avatar-too-large' as const, name });
			}

			const bytes = new Uint8Array(await file.arrayBuffer());
			const contentType = detectUserAvatarContentType(bytes);
			if (!contentType) return fail(400, { error: 'avatar-type-invalid' as const, name });

			const version = crypto.randomUUID();
			uploadedKey = userAvatarObjectKey(currentUser.id, version);
			await event.platform.env.ORGANIZATION_ASSETS.put(uploadedKey, bytes, {
				httpMetadata: { contentType }
			});
			image = userAvatarPath(version);
		}

		const database = createControlDb(event.platform.env.CONTROL_DB);
		try {
			await updateUserProfile(database, currentUser.id, {
				name,
				...(avatarAction === 'keep' ? {} : { image }),
				...(avatarSeed ? { avatarSeed } : {})
			});
		} catch (cause) {
			if (uploadedKey) await event.platform.env.ORGANIZATION_ASSETS.delete(uploadedKey);
			throw cause;
		}

		const previousKey = getManagedUserAvatarKey(currentUser.id, currentUser.image ?? null);
		if (previousKey && previousKey !== uploadedKey && avatarAction !== 'keep') {
			event.platform.ctx.waitUntil(event.platform.env.ORGANIZATION_ASSETS.delete(previousKey));
		}

		event.locals.log.set({
			outcome: { action: 'user_profile_updated', avatarAction }
		});
		return { success: true as const };
	}
};
