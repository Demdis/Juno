import { resolveConversationParticipation } from '$lib/server/conversation-participation';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const participation = await resolveConversationParticipation(event, {
		organizationSlug: event.params.organizationSlug,
		conversationSlug: event.params.conversationSlug
	});

	return {
		conversation: {
			id: participation.conversation.id,
			slug: participation.conversation.slug,
			title: participation.conversation.title,
			description: participation.conversation.description
		},
		state: await participation.repository.getState(
			participation.conversation,
			participation.participantId
		)
	};
};
