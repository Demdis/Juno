import { createControlDb } from '$lib/server/db/control/client';
import { user } from '$lib/server/db/control/schema';
import { userAvatarObjectKey, userAvatarPath } from '$lib/server/user-avatar';
import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	if (!event.platform) error(503, 'Cloudflare storage bindings are unavailable.');

	const expectedPath = userAvatarPath(event.params.version);
	const [resolved] = await createControlDb(event.platform.env.CONTROL_DB)
		.select({ id: user.id })
		.from(user)
		.where(eq(user.image, expectedPath))
		.limit(1);
	if (!resolved) error(404, 'Avatar not found.');

	const object = await event.platform.env.ORGANIZATION_ASSETS.get(
		userAvatarObjectKey(resolved.id, event.params.version)
	);
	if (!object) error(404, 'Avatar not found.');

	const headers = new Headers();
	headers.set('content-type', object.httpMetadata?.contentType ?? 'application/octet-stream');
	headers.set('etag', object.httpEtag);
	headers.set('cache-control', 'public, max-age=31536000, immutable');
	headers.set('x-content-type-options', 'nosniff');
	return new Response(object.body, { headers });
};
