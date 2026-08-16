import * as m from '$lib/paraglide/messages';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const redirectDestination = (value: string | null) =>
	value?.startsWith('/') && !value.startsWith('//') ? value : '/';

export const load: PageServerLoad = ({ url }) => ({
	passwordReset: url.searchParams.get('passwordReset') === 'true'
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

		try {
			await locals.auth.api.signInEmail({ body: { email, password } });
		} catch {
			return fail(400, {
				email,
				message: m.auth_sign_in_error_invalid()
			});
		}

		redirect(303, redirectDestination(url.searchParams.get('redirectTo')));
	}
};
