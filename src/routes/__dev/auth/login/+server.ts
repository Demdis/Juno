import { requireDevelopmentRoutes } from '$lib/server/development';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ locals, platform, request }) => {
	requireDevelopmentRoutes(platform?.env);

	const authUrl = new URL('/api/auth/development/login', request.url);
	return locals.auth.handler(new Request(authUrl, request));
};
