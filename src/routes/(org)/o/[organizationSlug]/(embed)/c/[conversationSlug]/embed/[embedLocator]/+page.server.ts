import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import { createParticipantContextRepository } from '$lib/server/repositories/participant-context';
import { createParticipantConversationRepository } from '$lib/server/repositories/participant-conversation';
import {
	createParticipantConversationEmbedsRepository,
	ParticipantConversationEmbedError
} from '$lib/server/repositories/participant-conversation-embeds';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform, setHeaders }) => {
	setHeaders({
		'cache-control': 'private, no-store',
		'referrer-policy': 'no-referrer',
		'x-robots-tag': 'noindex, nofollow, noarchive'
	});
	if (!platform) error(503, 'Embed unavailable.');
	const organization = await createParticipantContextRepository(
		controlDbFromEnv(platform.env)
	).findOrganizationBySlug(params.organizationSlug);
	if (!organization) error(404, 'Embed unavailable.');
	const database = organizationDbFromEnv(platform.env);
	const conversation = await createParticipantConversationRepository(database).findConversation(
		organization.id,
		params.conversationSlug
	);
	if (!conversation || conversation.status === 'draft' || conversation.status === 'archived') {
		error(404, 'Embed unavailable.');
	}
	const placement = await createParticipantConversationEmbedsRepository(database)
		.resolveFramePolicy({
			organizationId: organization.id,
			conversationId: conversation.id,
			locator: params.embedLocator
		})
		.catch((cause) => {
			if (cause instanceof ParticipantConversationEmbedError) error(404, 'Embed unavailable.');
			throw cause;
		});
	setHeaders({ 'content-security-policy': `frame-ancestors ${placement.frameAncestors}` });
	// The canonical fallback keeps the iframe's attribution, never its locator or credentials.
	const attribution = new URLSearchParams();
	if (placement.sourceSlug) attribution.set('source', placement.sourceSlug);
	if (placement.channel) attribution.set('channel', placement.channel);
	const canonicalPath = `/o/${encodeURIComponent(organization.slug)}/c/${encodeURIComponent(conversation.slug)}`;
	return {
		organization: { slug: organization.slug },
		conversation: { slug: conversation.slug, title: conversation.title },
		embedLocator: params.embedLocator,
		canonicalHref: attribution.size ? `${canonicalPath}?${attribution}` : canonicalPath
	};
};
