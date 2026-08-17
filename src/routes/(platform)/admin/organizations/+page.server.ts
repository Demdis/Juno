import { createControlDb } from '$lib/server/db/control/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import { createPlatformAdminRepository } from '$lib/server/repositories/platform-admin';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	requirePlatformAdministrator(locals.user, platform?.env, url.pathname);
	const repository = createPlatformAdminRepository(
		createControlDb(platform!.env.CONTROL_DB),
		createOrganizationDb(platform!.env.ORG_DB)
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
