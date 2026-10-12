import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	const [result, summaries] = await Promise.all([
		repository.listConversationFlowCardAnswers(
			organization.id,
			conversation.id,
			event.params.flowCardId
		),
		repository.listConversationFlowCardAnswerSummaries(organization.id, conversation.id, {
			flowCardId: event.params.flowCardId
		})
	]);
	const summary = summaries.cards[0]?.summary;
	if (result.status === 'not-found' || !summary) {
		error(404, m.conversation_admin_flow_answers_not_found());
	}

	return {
		card: result.card,
		summary,
		participantCount: summaries.participantCount,
		answers: result.answers.map((answer) => ({
			...answer,
			answeredAt: answer.answeredAt.toISOString()
		}))
	};
};
