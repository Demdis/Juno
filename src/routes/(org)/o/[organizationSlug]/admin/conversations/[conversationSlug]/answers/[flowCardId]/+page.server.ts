import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	const result = await repository.listConversationFlowCardAnswers(
		organization.id,
		conversation.id,
		event.params.flowCardId
	);
	if (result.status === 'not-found') {
		error(404, m.conversation_admin_flow_answers_not_found());
	}

	return {
		card: result.card,
		answers: result.answers.map((answer) => ({
			...answer,
			answeredAt: answer.answeredAt.toISOString()
		}))
	};
};
