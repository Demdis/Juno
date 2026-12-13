import { building } from '$app/environment';
import { getTextDirection } from '$lib/paraglide/runtime';
import { paraglideMiddleware } from '$lib/paraglide/server';
import { sentryEnabled, sentryInitOptions } from '$lib/sentry';
import { createAuth, type Auth } from '$lib/server/auth';
import {
	getApplicationServices,
	initializeApplicationServices,
	initializeSharedLiveUpdates,
	initializeVoteSequencingSweep
} from '$lib/server/application-services';
import { resolveDatabaseUrls } from '$lib/server/db/env';
import { withRequestPostgres } from '$lib/server/db/postgres';
import { withDevelopmentTrace } from '$lib/server/tracing';
import { redactAmbassadorInvitationPath } from '$lib/ambassador-invitation';
import { redactConversationReportLocatorPath } from '$lib/conversation-report';
import { redactOrganizationInvitationPath } from '$lib/organization-invitation';
import { ensureAnonymousParticipantCookie } from '$lib/server/conversation-participation';
import { getSessionCookie } from 'better-auth/cookies';
import {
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
import type { Handle, HandleServerError, ServerInit } from '@sveltejs/kit';

initLogger({
	env: { service: 'juno' },
	pretty: false,
	redact: true,
	stringify: true
});

const evlogHooks = createEvlogHooks();

// Building Better Auth constructs every endpoint and plugin schema. Node shares one env and
// execution context per process, so reuse the instance per context and database.
const authInstances = new WeakMap<object, Map<string, Auth>>();
const requestAuth = (
	database: string,
	env: App.RuntimeEnv,
	ctx: App.Platform['ctx'] | undefined
): Auth => {
	const owner = ctx ?? env;
	let byDatabase = authInstances.get(owner);
	if (!byDatabase) authInstances.set(owner, (byDatabase = new Map()));
	let auth = byDatabase.get(database);
	if (!auth) byDatabase.set(database, (auth = createAuth(database, env, ctx)));
	return auth;
};

const developmentTraceHandle: Handle = ({ event, resolve }) =>
	withDevelopmentTrace(event.locals.log, async () => resolve(event));

export const formOriginHandle: Handle = ({ event, resolve }) => {
	const contentType = event.request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
	const isProtocolEndpoint = /^\/api\/auth\/oauth2\/(token|revoke|introspect)$/.test(
		event.url.pathname
	);
	if (
		!isProtocolEndpoint &&
		['POST', 'PUT', 'PATCH', 'DELETE'].includes(event.request.method) &&
		contentType &&
		[
			'application/x-www-form-urlencoded',
			'multipart/form-data',
			'text/plain',
			'application/x-sveltekit-formdata'
		].includes(contentType) &&
		event.request.headers.get('origin') !== event.url.origin
	) {
		const message = 'Cross-site form submissions are forbidden';
		// Enhanced and remote forms parse the response as JSON; plain text crashes them.
		if (
			contentType === 'application/x-sveltekit-formdata' ||
			event.request.headers.get('accept') === 'application/json'
		) {
			return Response.json({ type: 'error', status: 403, error: { message } }, { status: 403 });
		}
		return new Response(message, { status: 403 });
	}
	return resolve(event);
};

const nodePlatformHandle: Handle = async ({ event, resolve }) => {
	if (!event.platform?.env) {
		const { createNodePlatform } = await import('$lib/server/node-platform');
		// adapter-node supplies request-specific `req`/`context`; preserve those while
		// adding the runtime services (asset storage, cache, waitUntil).
		event.platform = createNodePlatform(event.platform);
	}
	return resolve(event);
};

const applicationServicesHandle: Handle = ({ event, resolve }) => {
	event.locals.services = getApplicationServices();
	return resolve(event);
};

const streamingResponseHandle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	if (!response.headers.get('content-type')?.startsWith('text/event-stream')) return response;
	const headers = new Headers(response.headers);
	// nginx honors this even when proxy buffering was enabled globally.
	headers.set('x-accel-buffering', 'no');
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
};

const frameSecurityHandle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	if (!response.headers.get('content-type')?.includes('text/html')) return response;
	const headers = new Headers(response.headers);
	const isEmbedRoute = (event.route.id ?? '').includes('/(embed)/');
	if (isEmbedRoute) {
		if (!headers.has('content-security-policy')) {
			headers.set('content-security-policy', "frame-ancestors 'none'");
		}
		headers.delete('x-frame-options');
		headers.set('cache-control', 'private, no-store');
		headers.set('referrer-policy', 'no-referrer');
		headers.set('x-robots-tag', 'noindex, nofollow, noarchive');
	} else {
		const csp = headers.get('content-security-policy');
		if (!csp?.match(/(?:^|;)\s*frame-ancestors\s/i)) {
			headers.set('content-security-policy', `${csp ? `${csp}; ` : ''}frame-ancestors 'self'`);
		}
	}
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
};

// Initializes the Sentry server SDK per request; it is the only server-side Sentry init.
const sentryInitHandle: Handle = ({ event, resolve }) =>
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
	const isAdminMcp = event.route.id === '/api/admin/mcp';
	const isOAuth =
		event.url.pathname.startsWith('/auth/mcp/') ||
		event.url.pathname.startsWith('/api/auth/oauth2/') ||
		(event.url.pathname.startsWith('/auth/') &&
			event.url.searchParams.get('redirectTo')?.startsWith('/auth/mcp/'));
	event.locals.log.set({
		source: 'server',
		route: event.route.id ?? 'unmatched',
		path: redactConversationReportLocatorPath(
			redactAmbassadorInvitationPath(
				redactOrganizationInvitationPath(
					`${event.url.pathname}${isAdminMcp || isOAuth ? '' : event.url.search}`
				)
			)
		),
		...(event.params.organizationSlug
			? { organization: { slug: event.params.organizationSlug } }
			: {})
	});

	if (event.params.organizationSlug) {
		setTag('organization_slug', event.params.organizationSlug);
	}

	if (building) return resolve(event);
	// Infrastructure readiness is intentionally anonymous and contains no application data.
	// Skip auth/session/cookie side effects so an unhealthy auth dependency cannot hide a 503.
	if (event.route.id === '/readyz') return resolve(event);

	const env = event.platform?.env;
	if (!env) {
		throw new Error('Application platform bindings are unavailable.');
	}
	const databaseUrls = resolveDatabaseUrls(env);
	if (!env.BETTER_AUTH_SECRET) {
		throw new Error('BETTER_AUTH_SECRET is unavailable; copy .dev.vars.example to .dev.vars.');
	}
	const routeId = event.route.id ?? '';
	const isNonParticipatingRoute =
		isAdminMcp ||
		isOAuth ||
		event.url.pathname.startsWith('/.well-known/') ||
		routeId.includes('/(reporting)/') ||
		routeId.includes('/(embed)/') ||
		routeId.includes('/admin/conversations/[conversationSlug]/report');
	if (!isNonParticipatingRoute) ensureAnonymousParticipantCookie(event.cookies);

	return withRequestPostgres(async () => {
		event.locals.auth = requestAuth(databaseUrls.control, env, event.platform?.ctx);
		let currentSession: Awaited<ReturnType<Auth['api']['getSession']>> = null;
		if (!isAdminMcp && getSessionCookie(event.request)) {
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

const handleErrorImpl: HandleServerError = (input) => {
	const normalized = input.error instanceof Error ? input.error : new Error(String(input.error));
	const handled = evlogHooks.handleError(input);
	if (input.event.platform?.env?.SENTRY_ENVIRONMENT === 'staging') {
		return { message: normalized.message };
	}
	return handled;
};

export const init: ServerInit = async () => {
	initializeApplicationServices();
	if (!building && typeof process !== 'undefined' && process.env.ORGANIZATION_DATABASE_URL) {
		await initializeVoteSequencingSweep(process.env.ORGANIZATION_DATABASE_URL);
	}
	if (!building && typeof process !== 'undefined' && process.env.JUNO_LIVE_UPDATES === 'postgres') {
		const url = process.env.ORGANIZATION_DATABASE_URL;
		if (!url) throw new Error('Shared live updates require ORGANIZATION_DATABASE_URL.');
		await initializeSharedLiveUpdates(url);
	}
};

export const handle = sequence(
	formOriginHandle,
	nodePlatformHandle,
	applicationServicesHandle,
	streamingResponseHandle,
	frameSecurityHandle,
	// Local stress runs of production builds set JUNO_SENTRY=off so they never report to Sentry.
	...(sentryEnabled && (typeof process === 'undefined' || process.env.JUNO_SENTRY !== 'off')
		? [sentryInitHandle, sentryHandle()]
		: []),
	paraglideHandle,
	evlogHooks.handle,
	developmentTraceHandle,
	authenticationHandle
);
export const handleError = sentryEnabled ? handleErrorWithSentry(handleErrorImpl) : handleErrorImpl;
