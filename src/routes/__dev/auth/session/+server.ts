import { json } from '@sveltejs/kit';
import { requireDevelopmentRoutes } from '$lib/server/development';
import type { RequestHandler } from './$types';

// The session hook resolves cookies through `auth.api`, which works on any origin. Better Auth's
// `/api/auth/get-session` route only matches BETTER_AUTH_URL's exact origin, which differs between
// loopback and an orb portal, so `./dev-cli` verifies saved sessions here instead.
export const GET: RequestHandler = ({ locals, platform }) => {
	requireDevelopmentRoutes(platform?.env);
	if (!locals.user || !locals.session) return json(null);
	return json({
		user: { id: locals.user.id, email: locals.user.email },
		session: { expiresAt: locals.session.expiresAt, userAgent: locals.session.userAgent }
	});
};
