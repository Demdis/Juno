import { getRootAdministratorUserId } from '$lib/server/auth';
import { createControlDb } from '$lib/server/db/control/client';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform }) => {
	const database = createControlDb(platform!.env.CONTROL_DB);

	return { isInitialSetup: !(await getRootAdministratorUserId(database)) };
};

export const actions: Actions = {
	default: async ({ locals, platform, request }) => {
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

		let newUserId: string;
		try {
			const result = await locals.auth.api.signUpEmail({ body: { name, email, password } });
			newUserId = result.user.id;
		} catch {
			return fail(400, {
				name,
				email,
				message: 'Unable to create the account. Check the details or use another email.'
			});
		}

		const rootUserId = await getRootAdministratorUserId(createControlDb(platform!.env.CONTROL_DB));
		redirect(303, rootUserId === newUserId ? '/admin' : '/account');
	}
};
