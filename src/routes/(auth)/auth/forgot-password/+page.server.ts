import * as m from '$lib/paraglide/messages';
import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '')
			.trim()
			.toLowerCase();
		if (!email) return fail(400, { message: m.auth_error_email_required() });

		try {
			await locals.auth.api.requestPasswordReset({
				body: { email, redirectTo: '/auth/reset-password' }
			});
		} catch {
			// Keep the response indistinguishable for unknown accounts and delivery failures.
		}

		return { requested: true };
	}
};
