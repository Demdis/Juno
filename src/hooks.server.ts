import { building } from '$app/environment';
import { getTextDirection } from '$lib/paraglide/runtime';
import { paraglideMiddleware } from '$lib/paraglide/server';
import { createAuth } from '$lib/server/auth';
import {
	isCloudflareAccessConfigured,
	verifyCloudflareAccess
} from '$lib/server/cloudflare-access';
import { sequence } from '@sveltejs/kit/hooks';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { initLogger } from 'evlog';
import { createEvlogHooks } from 'evlog/sveltekit';
import type { Handle } from '@sveltejs/kit';

initLogger({
	env: { service: 'juno' },
	pretty: false,
	redact: true,
	stringify: true
});

const evlogHooks = createEvlogHooks();

const paraglideHandle: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ request, locale }) => {
		event.request = request;

		return resolve(event, {
			transformPageChunk: ({ html }) =>
				html.replace('%lang%', locale).replace('%dir%', getTextDirection(locale))
		});
	});

const authenticationHandle: Handle = async ({ event, resolve }) => {
	event.locals.log.set({
		source: 'server',
		route: event.route.id ?? 'unmatched',
		...(event.params.organizationSlug
			? { organization: { slug: event.params.organizationSlug } }
			: {})
	});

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

	event.locals.auth = createAuth(env.CONTROL_DB, env, event.platform?.ctx);
	const currentSession = await event.locals.auth.api.getSession({ headers: event.request.headers });

	if (currentSession) {
		event.locals.session = currentSession.session;
		event.locals.user = currentSession.user;
		event.locals.log.set({ user: { id: currentSession.user.id } });
	}

	return svelteKitHandler({ event, resolve, auth: event.locals.auth, building });
};

export const handle = sequence(paraglideHandle, evlogHooks.handle, authenticationHandle);
export const handleError = evlogHooks.handleError;
