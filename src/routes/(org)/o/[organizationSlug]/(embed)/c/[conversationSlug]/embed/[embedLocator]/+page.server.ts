import * as m from '$lib/paraglide/messages';
import { buildConversationLink } from '$lib/conversation-link';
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
	if (!platform) error(503, m.conversation_embed_error_unavailable());
	const organization = await createParticipantContextRepository(
		controlDbFromEnv(platform.env)
	).findOrganizationBySlug(params.organizationSlug);
	if (!organization) error(404, m.conversation_embed_error_unavailable());
	const database = organizationDbFromEnv(platform.env);
	const conversation = await createParticipantConversationRepository(database).findConversation(
		organization.id,
		params.conversationSlug
	);
	if (!conversation || conversation.status === 'draft' || conversation.status === 'archived') {
		error(404, m.conversation_embed_error_unavailable());
	}
	let placement;
	try {
		placement = await createParticipantConversationEmbedsRepository(database).resolveFramePolicy({
			organizationId: organization.id,
			conversationId: conversation.id,
			locator: params.embedLocator
		});
		setHeaders({ 'content-security-policy': `frame-ancestors ${placement.frameAncestors}` });
	} catch (cause) {
		if (cause instanceof ParticipantConversationEmbedError)
			error(404, m.conversation_embed_error_unavailable());
		throw cause;
	}
	return {
		organization: { slug: organization.slug },
		conversation: { slug: conversation.slug, title: conversation.title },
		embedLocator: params.embedLocator,
		canonicalHref: buildConversationLink(
			`/o/${encodeURIComponent(organization.slug)}/c/${encodeURIComponent(conversation.slug)}`,
			{ sourceSlug: placement.sourceSlug, channel: placement.channel }
		)
	};
};
