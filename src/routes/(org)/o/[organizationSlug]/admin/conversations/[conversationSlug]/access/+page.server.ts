import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const repository = createRequestOrganizationsRepository(event);
	const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
	if (!organization) error(404, m.organization_admin_organization_not_found());
	const conversation = await repository.findConversationBySlug(
		organization.id,
		event.params.conversationSlug
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());
	await repository.requireConversationPermission(organization.id, conversation.id, {
		conversationAccess: ['manage']
	});
	return {};
};
