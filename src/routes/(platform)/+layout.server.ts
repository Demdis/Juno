import { requirePlatformAdministrator } from '$lib/server/platform-authorization';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, platform, url }) => {
	const currentUser = requirePlatformAdministrator(locals.user, platform?.env, url.pathname);

	return {
		currentUser: {
			id: currentUser.id,
			name: currentUser.name,
			email: currentUser.email
		}
	};
};
