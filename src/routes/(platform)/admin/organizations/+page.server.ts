import { createControlDb } from '$lib/server/db/control/client';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform }) => {
	const repository = createPlatformAdminRepository(createControlDb(platform!.env.CONTROL_DB));

	return { organizations: await repository.listOrganizations() };
};
