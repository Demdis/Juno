import { createAvatarSeed } from '$lib/avatar/seed';
import type { ControlDb } from '$lib/server/db/control/client';
import { user } from '$lib/server/db/control/schema';
import { eq } from 'drizzle-orm';

export const regenerateUserAvatarSeed = async (database: ControlDb, userId: string) => {
	const avatarSeed = createAvatarSeed();
	await database.update(user).set({ avatarSeed }).where(eq(user.id, userId));
	return avatarSeed;
};
