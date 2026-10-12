import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	await repository.requireConversationPermission(organization.id, conversation.id, {
		participantData: ['read']
	});
	const { participantCount, cards } = await repository.listConversationFlowCardAnswerSummaries(
		organization.id,
		conversation.id
	);

	return {
		participantCount,
		cards
	};
};
