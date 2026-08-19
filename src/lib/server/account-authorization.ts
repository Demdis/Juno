import type { Auth } from '$lib/server/auth';
import { error, redirect } from '@sveltejs/kit';

export const requirePermanentAccountUser = (locals: App.Locals, pathname: string) => {
	if (!locals.user) redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
	if (locals.user.isAnonymous) error(403, 'A permanent account is required.');
	return locals.user;
};

export const canCreateOrganizationApplication = async (auth: Auth, userId: string) => {
	const result = await auth.api.userHasPermission({
		body: {
			userId,
			permissions: { organizationApplication: ['create'] }
		}
	});

	return result.success;
};
