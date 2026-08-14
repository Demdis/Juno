import { building } from '$app/environment';
import { createAuth } from '$lib/server/auth';
import {
	isCloudflareAccessConfigured,
	verifyCloudflareAccess
} from '$lib/server/cloudflare-access';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	if (building) return resolve(event);

	const env = event.platform?.env;
	if (!env?.CONTROL_DB) {
		throw new Error(
			'D1 binding "CONTROL_DB" is unavailable; run the app through Vite or Wrangler.'
		);
	}
	if (!env.BETTER_AUTH_SECRET) {
		throw new Error('BETTER_AUTH_SECRET is unavailable; copy .dev.vars.example to .dev.vars.');
	}
	if (isCloudflareAccessConfigured(env) && !(await verifyCloudflareAccess(event.request, env))) {
		return new Response('Forbidden', { status: 403 });
	}

	event.locals.auth = createAuth(env.CONTROL_DB, env);
	const currentSession = await event.locals.auth.api.getSession({ headers: event.request.headers });

	if (currentSession) {
		event.locals.session = currentSession.session;
		event.locals.user = currentSession.user;
	}

	return svelteKitHandler({ event, resolve, auth: event.locals.auth, building });
};
