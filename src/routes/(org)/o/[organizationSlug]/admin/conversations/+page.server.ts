import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	const { repository, ambassadors } = createRequestOrganizationsContext(event);
	const [conversations, assignments] = await Promise.all([
		repository.listConversations(organization.id),
		ambassadors.listAssignedConversationSummaries(organization.id)
	]);
	const visibleIds = new Set(conversations.map((conversation) => conversation.id));

	return {
		assignedConversations: assignments
			.filter((conversation) => !visibleIds.has(conversation.id))
			.map((conversation) => ({
				...conversation,
				updatedAt: conversation.updatedAt.toISOString()
			})),
		conversations: conversations.map((conversation) => ({
			...conversation,
			updatedAt: conversation.updatedAt.toISOString()
		}))
	};
};
