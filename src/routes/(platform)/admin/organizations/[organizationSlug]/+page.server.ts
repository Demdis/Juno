import { createControlDb } from '$lib/server/db/control/client';
import * as m from '$lib/paraglide/messages';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformAdminRepository(
		createControlDb(platform!.env.CONTROL_DB),
		createOrganizationDb(platform!.env.ORG_DB)
	);
	const organization = await repository.getOrganizationBySlug(params.organizationSlug);
	if (!organization) error(404, m.platform_admin_error_organization_not_found());
	return { organization };
};
