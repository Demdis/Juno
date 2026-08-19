import { listOrganizationAdministrationOptions } from '$lib/server/organization-navigation';
import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const currentUser = requirePlatformAdministrator(
		event.locals.user,
		event.platform?.env,
		event.url.pathname
	);

	return {
		currentUser: {
			id: currentUser.id,
			name: currentUser.name,
			email: currentUser.email,
			image: currentUser.image ?? null,
			avatarSeed: currentUser.avatarSeed ?? null
		},
		organizations: await listOrganizationAdministrationOptions(event)
	};
};
