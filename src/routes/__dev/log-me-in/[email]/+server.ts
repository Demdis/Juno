import { error, redirect } from '@sveltejs/kit';
import { safeLocalRedirect } from '$lib/server/auth-redirect';
import { requireDevelopmentRoutes } from '$lib/server/development';
import type { RequestHandler } from './$types';

/** Amp's portal proxy authenticates collaborators and sets this header; a cross-site page cannot. */
const isPortalCollaborator = (headers: Headers) => {
	const claims = new Set(
		headers
			.get('x-amp-authenticated')
			?.split(',')
			.map((c) => c.trim())
	);
	return ['amp-user', 'workspace-member', 'collaborator'].every((claim) =>
		claims.has(`${claim}=yes`)
	);
};

/**
 * Browser sign-in link for development: `/__dev/log-me-in/<email>?returnTo=/path`. Only a top-level
 * or iframe navigation that was typed, same-origin, or made by an authenticated portal collaborator
 * may set the session, so another site cannot log a developer in as someone else (login CSRF).
 */
export const GET: RequestHandler = async ({
	locals,
	params,
	platform,
	request,
	setHeaders,
	url
}) => {
	requireDevelopmentRoutes(platform?.env);
	setHeaders({ 'cache-control': 'no-store' });
	const headers = request.headers;
	const destination = headers.get('sec-fetch-dest');
	const navigation =
		headers.get('sec-fetch-mode') === 'navigate' &&
		(destination === 'document' || destination === 'iframe');
	const site = headers.get('sec-fetch-site');
	if (!navigation || !(site === 'none' || site === 'same-origin' || isPortalCollaborator(headers)))
		error(403, 'Open this development sign-in link directly in the browser.');

	try {
		await locals.auth.api.developmentLogin({ body: { email: params.email } });
	} catch {
		error(404, `No development user with email ${params.email}.`);
	}
	redirect(303, safeLocalRedirect(url.searchParams.get('returnTo'), '/account'));
};
