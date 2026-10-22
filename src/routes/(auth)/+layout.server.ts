import { safeOrganizationInvitationRedirect } from '$lib/server/auth-redirect';
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url }) => {
	if (locals.user && !locals.user.isAnonymous)
		redirect(303, safeOrganizationInvitationRedirect(url.searchParams.get('redirectTo')));
};
