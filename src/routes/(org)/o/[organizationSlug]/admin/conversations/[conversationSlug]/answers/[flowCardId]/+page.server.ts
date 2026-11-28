import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	await repository.requireConversationPermission(organization.id, conversation.id, {
		participantData: ['read']
	});
	redirect(
		303,
		`/o/${encodeURIComponent(organization.slug)}/admin/conversations/${encodeURIComponent(conversation.slug)}/flow/${encodeURIComponent(event.params.flowCardId)}`
	);
};
