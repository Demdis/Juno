import * as m from '$lib/paraglide/messages';
import { safeLocalRedirect } from '$lib/server/auth-redirect';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => ({
	invalidToken: url.searchParams.get('error') === 'INVALID_TOKEN' || !url.searchParams.has('token'),
	redirectTo: safeLocalRedirect(url.searchParams.get('redirectTo'))
});

export const actions: Actions = {
	default: async ({ locals, request, url }) => {
		const token = url.searchParams.get('token');
		if (!token) return fail(400, { message: m.auth_reset_invalid() });

		const formData = await request.formData();
		const password = String(formData.get('password') ?? '');
		const passwordConfirmation = String(formData.get('passwordConfirmation') ?? '');
		if (password.length < 8) {
			return fail(400, { message: m.auth_error_password_minimum() });
		}
		if (password !== passwordConfirmation) {
			return fail(400, { message: m.auth_error_password_mismatch() });
		}

		try {
			await locals.auth.api.resetPassword({ body: { newPassword: password, token } });
		} catch {
			return fail(400, { message: m.auth_reset_invalid() });
		}

		const redirectTo = safeLocalRedirect(url.searchParams.get('redirectTo'));
		redirect(303, `/auth/sign-in?passwordReset=true&redirectTo=${encodeURIComponent(redirectTo)}`);
	}
};
