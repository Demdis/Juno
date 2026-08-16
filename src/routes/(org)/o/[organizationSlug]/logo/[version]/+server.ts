import { createControlDb } from '$lib/server/db/control/client';
import { organization } from '$lib/server/db/control/schema';
import { organizationLogoObjectKey, organizationLogoPath } from '$lib/server/organization-logo';
import { error } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	if (!event.platform) error(503, 'Cloudflare storage bindings are unavailable.');
	const expectedPath = organizationLogoPath(event.params.organizationSlug, event.params.version);
	const [resolved] = await createControlDb(event.platform.env.CONTROL_DB)
		.select({ id: organization.id })
		.from(organization)
		.where(
			and(eq(organization.slug, event.params.organizationSlug), eq(organization.logo, expectedPath))
		)
		.limit(1);
	if (!resolved) error(404, 'Organization logo not found.');

	const object = await event.platform.env.ORGANIZATION_ASSETS.get(
		organizationLogoObjectKey(resolved.id, event.params.version)
	);
	if (!object) error(404, 'Organization logo not found.');

	const headers = new Headers();
	headers.set('content-type', object.httpMetadata?.contentType ?? 'application/octet-stream');
	headers.set('etag', object.httpEtag);
	headers.set('cache-control', 'public, max-age=31536000, immutable');
	headers.set('x-content-type-options', 'nosniff');
	return new Response(object.body, { headers });
};
