import { safeOrganizationInvitationRedirect } from '$lib/server/auth-redirect';
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url, route }) => {
	// Consent needs the signed-in administrator; an explicit OAuth login may require reauthentication.
	if (route.id?.startsWith('/(auth)/auth/mcp/')) return;
	const destination = url.searchParams.get('redirectTo');
	if (destination?.startsWith('/auth/mcp/login?')) return;
	if (locals.user && !locals.user.isAnonymous)
		redirect(303, safeOrganizationInvitationRedirect(url.searchParams.get('redirectTo')));
};
