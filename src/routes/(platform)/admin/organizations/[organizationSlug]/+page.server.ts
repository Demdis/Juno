import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import * as m from '$lib/paraglide/messages';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformAdminRepository(
		controlDbFromEnv(platform!.env),
		organizationDbFromEnv(platform!.env)
	);
	const organization = await repository.getOrganizationBySlug(params.organizationSlug);
	if (!organization) error(404, m.platform_admin_error_organization_not_found());
	return { organization };
};
