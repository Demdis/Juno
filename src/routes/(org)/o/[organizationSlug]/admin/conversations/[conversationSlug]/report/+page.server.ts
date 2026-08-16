import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	await createRequestOrganizationsRepository(event).requireConversationPermission(
		organization.id,
		conversation.id,
		{ report: ['read'] }
	);
	return {};
};
