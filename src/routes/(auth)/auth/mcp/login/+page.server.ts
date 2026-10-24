import { verifyOAuthQueryParams } from '@better-auth/oauth-provider';
import * as m from '$lib/paraglide/messages';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, platform }) => {
	if (!(await verifyOAuthQueryParams(url.search.slice(1), platform!.env.BETTER_AUTH_SECRET!)))
		error(400, m.auth_mcp_invalid_request());
	// Preserve the signed request for Better Auth's supported sign-in continuation hook.
	const resume = url.pathname + url.search;
	redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(resume)}`);
};
