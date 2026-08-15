import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';

const redirectDestination = (value: string | null) =>
	value?.startsWith('/') && !value.startsWith('//') ? value : '/';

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
				message: 'Enter your email address and password.'
			});
		}

		try {
			await locals.auth.api.signInEmail({ body: { email, password } });
		} catch {
			return fail(400, {
				email,
				message: 'Unable to sign in with those credentials.'
			});
		}

		redirect(303, redirectDestination(url.searchParams.get('redirectTo')));
	}
};
