import * as m from '$lib/paraglide/messages';
import { safeLocalRedirect } from '$lib/server/auth-redirect';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => ({
	redirectTo: safeLocalRedirect(url.searchParams.get('redirectTo'))
});

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '')
			.trim()
			.toLowerCase();
		if (!email) return fail(400, { message: m.auth_error_email_required() });

		const redirectTo = safeLocalRedirect(url.searchParams.get('redirectTo'));
		try {
			await locals.auth.api.requestPasswordReset({
				body: {
					email,
					redirectTo: `/auth/reset-password?redirectTo=${encodeURIComponent(redirectTo)}`
				}
			});
		} catch {
			// Keep the response indistinguishable for unknown accounts and delivery failures.
		}

		return { requested: true };
	}
};
