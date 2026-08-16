import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	const conversations = await repository.listConversations(organization.id);

	return {
		conversations: conversations.map((conversation) => ({
			...conversation,
			updatedAt: conversation.updatedAt.toISOString()
		}))
	};
};
