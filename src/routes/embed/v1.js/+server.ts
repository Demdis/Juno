import { EMBED_LOADER_SOURCE } from '$lib/embed/loader';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
	new Response(EMBED_LOADER_SOURCE, {
		headers: {
			'cache-control': 'public, max-age=31536000, immutable',
			'content-type': 'text/javascript; charset=utf-8',
			'x-content-type-options': 'nosniff'
		}
	});
