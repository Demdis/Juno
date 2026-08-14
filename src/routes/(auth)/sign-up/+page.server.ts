import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ locals, request }) => {
		const formData = await request.formData();
		const name = String(formData.get('name') ?? '').trim();
		const email = String(formData.get('email') ?? '')
			.trim()
			.toLowerCase();
		const password = String(formData.get('password') ?? '');
		const passwordConfirmation = String(formData.get('passwordConfirmation') ?? '');

		if (!name || !email || !password) {
			return fail(400, { name, email, message: 'Complete every required field.' });
		}
		if (password.length < 8) {
			return fail(400, { name, email, message: 'Password must be at least 8 characters.' });
		}
		if (password !== passwordConfirmation) {
			return fail(400, { name, email, message: 'Passwords do not match.' });
		}

		try {
			await locals.auth.api.signUpEmail({ body: { name, email, password } });
		} catch {
			return fail(400, {
				name,
				email,
				message: 'Unable to create the account. Check the details or use another email.'
			});
		}

		redirect(303, '/');
	}
};
