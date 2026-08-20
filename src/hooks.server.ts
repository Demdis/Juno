import { building } from '$app/environment';
import { getTextDirection } from '$lib/paraglide/runtime';
import { paraglideMiddleware } from '$lib/paraglide/server';
import { sentryInitOptions } from '$lib/sentry';
import { createAuth, type Auth } from '$lib/server/auth';
import { resolveDatabaseUrls } from '$lib/server/db/env';
import { withRequestPostgres } from '$lib/server/db/postgres';
import { ensureAnonymousParticipantCookie } from '$lib/server/conversation-participation';
import { getSessionCookie } from 'better-auth/cookies';
import {
	isCloudflareAccessConfigured,
	verifyCloudflareAccess
} from '$lib/server/cloudflare-access';
import {
	captureException,
	handleErrorWithSentry,
	initCloudflareSentryHandle,
	sentryHandle,
	setTag,
	setUser
} from '@sentry/sveltekit';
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

const sentryCloudflareHandle: Handle = ({ event, resolve }) =>
	initCloudflareSentryHandle({
		...sentryInitOptions,
		environment: event.platform?.env.SENTRY_ENVIRONMENT ?? sentryInitOptions.environment
	})({ event, resolve });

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

	if (event.params.organizationSlug) {
		setTag('organization_slug', event.params.organizationSlug);
	}

	if (building) return resolve(event);

	const env = event.platform?.env;
	if (!env) {
		throw new Error('Application platform bindings are unavailable.');
	}
	const databaseUrls = resolveDatabaseUrls(env);
	if (!env.BETTER_AUTH_SECRET) {
		throw new Error('BETTER_AUTH_SECRET is unavailable; copy .dev.vars.example to .dev.vars.');
	}
	if (isCloudflareAccessConfigured(env) && !(await verifyCloudflareAccess(event.request, env))) {
		return new Response('Forbidden', { status: 403 });
	}
	ensureAnonymousParticipantCookie(event.cookies);

	return withRequestPostgres(async () => {
		event.locals.auth = createAuth(databaseUrls.control, env, event.platform?.ctx);
		let currentSession: Awaited<ReturnType<Auth['api']['getSession']>> = null;
		if (getSessionCookie(event.request)) {
			try {
				currentSession = await event.locals.auth.api.getSession({
					headers: event.request.headers
				});
			} catch {
				event.locals.log.set({ auth: { sessionLookup: 'failed' } });
			}
		}

		if (currentSession) {
			event.locals.session = currentSession.session;
			event.locals.user = currentSession.user;
			event.locals.log.set({ user: { id: currentSession.user.id } });
			setUser({ id: currentSession.user.id });
		} else {
			setUser(null);
		}

		return svelteKitHandler({ event, resolve, auth: event.locals.auth, building });
	});
};

export const handle = sequence(
	sentryCloudflareHandle,
	sentryHandle(),
	paraglideHandle,
	evlogHooks.handle,
	authenticationHandle
);
export const handleError = handleErrorWithSentry((input) => {
	const normalized = input.error instanceof Error ? input.error : new Error(String(input.error));
	captureException(normalized);
	const handled = evlogHooks.handleError(input);
	if (input.event.platform?.env.SENTRY_ENVIRONMENT === 'staging') {
		return { message: normalized.message };
	}
	return handled;
});
