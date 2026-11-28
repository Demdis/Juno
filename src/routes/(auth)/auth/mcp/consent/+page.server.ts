import { createHash } from 'node:crypto';
import * as m from '$lib/paraglide/messages';
import { verifyOAuthQueryParams } from '@better-auth/oauth-provider';
import { adminMcpResource, adminMcpScope } from '$lib/server/admin-mcp-oauth';
import { isPlatformAdministrator } from '$lib/server/platform-authorization';
import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const cookieName = 'juno_mcp_consent';
const cookiePath = '/auth/mcp/consent';
const binding = (query: string, sessionId: string) =>
	createHash('sha256')
		.update(JSON.stringify([query, sessionId]))
		.digest('hex');

async function context(event: RequestEvent) {
	const query = event.url.search.slice(1);
	if (!(await verifyOAuthQueryParams(query, event.platform!.env.BETTER_AUTH_SECRET!)))
		error(400, m.auth_mcp_invalid_request());
	const session = await event.locals.auth.api.getSession({
		headers: event.request.headers,
		query: { disableCookieCache: true, disableRefresh: true }
	});
	if (!session)
		redirect(
			303,
			`/auth/sign-in?redirectTo=${encodeURIComponent(event.url.pathname + event.url.search)}`
		);
	if (
		session.user.banned ||
		session.session.impersonatedBy ||
		!isPlatformAdministrator(session.user, event.platform!.env)
	)
		error(403, m.auth_mcp_admin_required());
	const params = new URLSearchParams(query);
	if (params.get('ba_pl') !== session.session.id) error(400, m.auth_mcp_session_changed());
	const scopes = (params.get('scope') ?? '').split(' ');
	if (
		scopes.some((scope) => ![adminMcpScope, 'offline_access'].includes(scope)) ||
		params
			.getAll('resource')
			.some((resource) => resource !== adminMcpResource(event.platform!.env.BETTER_AUTH_URL!))
	)
		error(400, m.auth_mcp_invalid_permissions());
	const client = await event.locals.auth.api.getOAuthClientPublic({
		headers: event.request.headers,
		query: { client_id: params.get('client_id')! }
	});
	return { query, session, params, client, scopes };
}

export const load: PageServerLoad = async (event) => {
	event.setHeaders({
		'cache-control': 'no-store',
		// Preserve the Origin on native same-origin forms, but never leak the query to the callback.
		'referrer-policy': 'same-origin',
		'content-security-policy': "frame-ancestors 'none'"
	});
	const { query, session, client, params, scopes } = await context(event);
	event.cookies.set(cookieName, binding(query, session.session.id), {
		path: cookiePath,
		httpOnly: true,
		sameSite: 'strict',
		secure: event.url.protocol === 'https:',
		maxAge: 300
	});
	return {
		clientName: client.client_name || params.get('client_id')!,
		clientId: params.get('client_id')!,
		callback: params.get('redirect_uri')!,
		read: scopes.includes(adminMcpScope),
		offline: scopes.includes('offline_access')
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { query, session } = await context(event);
		if (event.cookies.get(cookieName) !== binding(query, session.session.id))
			error(400, m.auth_mcp_request_changed());
		event.cookies.delete(cookieName, { path: cookiePath });
		const form = await event.request.formData();
		const decision = form.get('decision');
		if (decision !== 'approve' && decision !== 'deny') error(400, m.auth_mcp_invalid_decision());
		const result = await event.locals.auth.api.oauth2Consent({
			request: event.request,
			headers: new Headers(event.request.headers),
			asResponse: false,
			body: { accept: decision === 'approve', oauth_query: query }
		});
		// The provider, not form input, chooses the registered callback and binds state/issuer/code.
		redirect(303, result.url);
	}
};
