export const createAvatarSeed = () => crypto.randomUUID();

export const resolveAvatarSeed = (user: { id: string; avatarSeed?: string | null }) =>
	user.avatarSeed || user.id;
