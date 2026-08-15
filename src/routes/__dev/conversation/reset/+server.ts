import { dev } from '$app/environment';
import { developmentParticipantCookie } from '$lib/server/development-conversation';
import { requireDevelopmentRoutes } from '$lib/server/development';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ cookies, platform }) => {
	requireDevelopmentRoutes(platform?.env);
	cookies.set(developmentParticipantCookie, '', {
		path: '/__dev/conversation',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: 0
	});
	return json({ reset: true });
};
