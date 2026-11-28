import * as m from '$lib/paraglide/messages';
import { safeLocalRedirect } from '$lib/server/auth-redirect';
import { developmentRoutesEnabled } from '$lib/server/development';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url, platform }) => ({
	developmentLoginEnabled: developmentRoutesEnabled(platform?.env),
	passwordReset: url.searchParams.get('passwordReset') === 'true',
	redirectTo: safeLocalRedirect(url.searchParams.get('redirectTo'))
});

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '')
			.trim()
			.toLowerCase();
		const password = String(formData.get('password') ?? '');

		if (!email || !password) {
			return fail(400, {
				email,
				message: m.auth_sign_in_error_required()
			});
		}

		let destination = safeLocalRedirect(url.searchParams.get('redirectTo'));
		try {
			if (destination.startsWith('/auth/mcp/login?')) {
				const headers = new Headers(request.headers);
				headers.set('accept', 'application/json');
				const response = await locals.auth.api.signInEmail({
					request,
					headers,
					body: { email, password, ...{ oauth_query: new URL(destination, url).search.slice(1) } },
					asResponse: true
				});
				if (!response.ok) throw new Error('OAuth sign-in failed');
				const authorization = z
					.object({ redirect: z.literal(true), url: z.string() })
					.parse(await response.json());
				// Only the provider's validated, signed authorization request may choose this destination.
				destination = authorization.url;
			} else await locals.auth.api.signInEmail({ body: { email, password } });
		} catch {
			return fail(400, {
				email,
				message: m.auth_sign_in_error_invalid()
			});
		}

		redirect(303, destination);
	}
};
