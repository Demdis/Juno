import { canCreateOrganizationApplication } from '$lib/server/account-authorization';
import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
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
			email: locals.user.email
		},
		canCreateOrganizationApplication: await canCreateOrganizationApplication(
			locals.auth,
			locals.user.id
		)
	};
};
