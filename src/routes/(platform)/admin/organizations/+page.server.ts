import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformAdminRepository(
		controlDbFromEnv(platform!.env),
		organizationDbFromEnv(platform!.env)
	);
	const query = url.searchParams.get('q')?.trim() ?? '';
	const normalizedQuery = query.toLocaleLowerCase();
	const organizations = await repository.listOrganizations();

	return {
		query,
		organizations: normalizedQuery
			? organizations.filter((currentOrganization) =>
					[currentOrganization.name, currentOrganization.slug]
						.join(' ')
						.toLocaleLowerCase()
						.includes(normalizedQuery)
				)
			: organizations,
		createdSlug: url.searchParams.get('created')
	};
};
