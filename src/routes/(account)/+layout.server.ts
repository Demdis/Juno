import { canCreateOrganizationApplication } from '$lib/server/account-authorization';
import { listOrganizationAdministrationOptions } from '$lib/server/organization-navigation';
import { isPlatformAdministrator } from '$lib/server/platform-authorization';
import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const { locals, url } = event;
	if (!locals.user) {
		redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(url.pathname)}`);
	}
	if (locals.user.isAnonymous) {
		error(403, 'A permanent account is required.');
	}

	return {
		currentUser: {
			id: locals.user.id,
			name: locals.user.name,
			email: locals.user.email,
			image: locals.user.image ?? null,
			avatarSeed: locals.user.avatarSeed ?? null
		},
		canCreateOrganizationApplication: await canCreateOrganizationApplication(
			locals.auth,
			locals.user.id
		),
		isPlatformAdministrator: isPlatformAdministrator(locals.user, event.platform?.env),
		organizations: await listOrganizationAdministrationOptions(event)
	};
};
