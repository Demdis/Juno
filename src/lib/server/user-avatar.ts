import { createAvatarSeed } from '$lib/avatar/seed';
import { detectRasterImageContentType } from '$lib/server/image-content-type';
import type { ControlDb } from '$lib/server/db/control/client';
import { user } from '$lib/server/db/control/schema';
import { eq } from 'drizzle-orm';

export const USER_AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const USER_AVATAR_NAME_MAX_LENGTH = 100;

const versionPattern = /^[0-9a-f-]{36}$/;

export const userAvatarPath = (version: string) => `/account/avatars/${version}`;

export const userAvatarObjectKey = (userId: string, version: string) =>
	`user-avatars/${userId}/${version}`;

export const isAvatarSeed = (value: string) => versionPattern.test(value);

export const getManagedUserAvatarKey = (userId: string, image: string | null) => {
	if (!image) return null;
	const prefix = '/account/avatars/';
	if (!image.startsWith(prefix)) return null;
	const version = image.slice(prefix.length);
	return versionPattern.test(version) ? userAvatarObjectKey(userId, version) : null;
};

export const detectUserAvatarContentType = detectRasterImageContentType;

export const regenerateUserAvatarSeed = async (database: ControlDb, userId: string) => {
	const avatarSeed = createAvatarSeed();
	await database.update(user).set({ avatarSeed }).where(eq(user.id, userId));
	return avatarSeed;
};

export const updateUserProfile = async (
	database: ControlDb,
	userId: string,
	values: { name: string; image?: string | null; avatarSeed?: string }
) => {
	await database.update(user).set(values).where(eq(user.id, userId));
};
