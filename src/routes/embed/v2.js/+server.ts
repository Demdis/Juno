import { EMBED_LOADER_SOURCE } from '$lib/embed/loader';
import type { RequestHandler } from './$types';

// Asset revisions are independent of the v1 messaging protocol. A new URL bypasses
// already-fresh immutable v1 responses; changing their server headers cannot do that.
export const GET: RequestHandler = () =>
	new Response(EMBED_LOADER_SOURCE, {
		headers: {
			'cache-control': 'public, max-age=31536000, immutable',
			'content-type': 'text/javascript; charset=utf-8',
			'x-content-type-options': 'nosniff'
		}
	});
