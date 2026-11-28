import { applicationReady } from '$lib/server/readiness';
import type { RequestHandler } from './$types';

/** Anonymous infrastructure status only. Never return dependency errors or configuration. */
export const GET: RequestHandler = async ({ platform, locals }) => {
	const ready = platform?.env ? await applicationReady(platform.env, locals.services) : false;
	return new Response(ready ? 'ready\n' : 'unavailable\n', {
		status: ready ? 200 : 503,
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
	});
};
