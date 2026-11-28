import * as m from '$lib/paraglide/messages';
import { claimRootAdministrator, getRootAdministratorUserId } from '$lib/server/auth';
import { safeLocalRedirect } from '$lib/server/auth-redirect';
import { controlDbFromEnv } from '$lib/server/db/env';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform, url }) => {
	const database = controlDbFromEnv(platform!.env);

	return {
		isInitialSetup: !(await getRootAdministratorUserId(database)),
		redirectTo: safeLocalRedirect(url.searchParams.get('redirectTo'), '/account')
	};
};

export const actions: Actions = {
	default: async ({ locals, platform, request, url }) => {
		const formData = await request.formData();
		const name = String(formData.get('name') ?? '').trim();
		const email = String(formData.get('email') ?? '')
			.trim()
			.toLowerCase();
		const password = String(formData.get('password') ?? '');
		const passwordConfirmation = String(formData.get('passwordConfirmation') ?? '');

		if (!name || !email || !password) {
			return fail(400, { name, email, message: m.auth_sign_up_error_required() });
		}
		if (password.length < 8) {
			return fail(400, { name, email, message: m.auth_error_password_minimum() });
		}
		if (password !== passwordConfirmation) {
			return fail(400, { name, email, message: m.auth_error_password_mismatch() });
		}

		const redirectTo = safeLocalRedirect(url.searchParams.get('redirectTo'), '/account');
		let result: Awaited<ReturnType<typeof locals.auth.api.signUpEmail>>;
		try {
			result = await locals.auth.api.signUpEmail({
				body: { name, email, password, callbackURL: redirectTo }
			});
		} catch {
			return fail(400, {
				name,
				email,
				message: m.auth_sign_up_error_create()
			});
		}

		const database = controlDbFromEnv(platform!.env);
		await claimRootAdministrator(database, result.user.id);
		const rootUserId = await getRootAdministratorUserId(database);
		if (rootUserId === result.user.id) {
			await locals.auth.api.signInEmail({ body: { email, password } });
			redirect(303, '/admin');
		}
		if (result.token) redirect(303, redirectTo);

		return { verificationSent: true };
	}
};
