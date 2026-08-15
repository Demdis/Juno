import { command, getRequestEvent, query } from '$app/server';
import {
	conversationLocatorSchema,
	submitConversationCardInputSchema
} from '$lib/conversation-voting/schemas';
import { resolveConversationParticipation } from '$lib/server/conversation-participation';

export const getConversationVotingState = query(conversationLocatorSchema, async (locator) => {
	const event = getRequestEvent();
	const participation = await resolveConversationParticipation(event, locator);
	return participation.repository.getState(participation.conversation, participation.participantId);
});

export const submitConversationCard = command(
	submitConversationCardInputSchema,
	async ({ organizationSlug, conversationSlug, ...submission }) => {
		const event = getRequestEvent();
		const participation = await resolveConversationParticipation(event, {
			organizationSlug,
			conversationSlug
		});
		const result = await participation.repository.submit(
			participation.conversation,
			participation.participantId,
			submission
		);
		event.locals.log.set({
			conversation: {
				id: participation.conversation.id,
				operation: 'submit-card',
				cardKind: submission.answer.kind
			},
			outcome: { disposition: result.disposition }
		});
		return result;
	}
);
