import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import { organization } from '$lib/server/db/control/schema';
import { conversations } from '$lib/server/db/organization/schema';
import {
	conversationCoverImageObjectKey,
	conversationCoverImagePath
} from '$lib/server/conversation-cover-image';
import { error } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	if (!event.platform) error(503, 'Cloudflare storage bindings are unavailable.');
	const expectedPath = conversationCoverImagePath(
		event.params.organizationSlug,
		event.params.conversationSlug,
		event.params.version
	);
	const [resolvedOrganization] = await controlDbFromEnv(event.platform.env)
		.select({ id: organization.id })
		.from(organization)
		.where(eq(organization.slug, event.params.organizationSlug))
		.limit(1);
	if (!resolvedOrganization) error(404, 'Conversation cover not found.');

	const [resolvedConversation] = await organizationDbFromEnv(event.platform.env)
		.select({ id: conversations.id })
		.from(conversations)
		.where(
			and(
				eq(conversations.organizationId, resolvedOrganization.id),
				eq(conversations.slug, event.params.conversationSlug),
				eq(conversations.coverImage, expectedPath)
			)
		)
		.limit(1);
	if (!resolvedConversation) error(404, 'Conversation cover not found.');

	const object = await event.platform.env.ORGANIZATION_ASSETS.get(
		conversationCoverImageObjectKey(
			resolvedOrganization.id,
			resolvedConversation.id,
			event.params.version
		)
	);
	if (!object) error(404, 'Conversation cover not found.');

	const headers = new Headers();
	headers.set('content-type', object.httpMetadata?.contentType ?? 'application/octet-stream');
	headers.set('etag', object.httpEtag);
	headers.set('cache-control', 'public, max-age=31536000, immutable');
	headers.set('x-content-type-options', 'nosniff');
	return new Response(object.body, { headers });
};
