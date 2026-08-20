import * as m from '$lib/paraglide/messages';
import { conversationLiveTopics } from '$lib/server/conversation-live';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { conversation } = await event.parent();
	return { defaultLanguage: conversation.defaultLanguage };
};

export const actions: Actions = {
	default: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());
		const conversation = await repository.findConversationBySlug(
			organization.id,
			event.params.conversationSlug
		);
		if (!conversation) error(404, m.organization_admin_conversation_not_found());

		const formData = await event.request.formData();
		const body = String(formData.get('body') ?? '').trim();
		const result = await repository.createAdminStatement({
			organizationId: organization.id,
			conversationId: conversation.id,
			body,
			originalLanguage: conversation.defaultLanguage
		});
		if (result.status === 'invalid') {
			return fail(400, { message: m.organization_admin_statement_body_invalid() });
		}
		if (conversation.pendingStatementsVisible) {
			const { eligibility } = conversationLiveTopics(organization.id, conversation.id);
			event.locals.services.liveUpdates.invalidate(eligibility);
		}

		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: {
				action: 'conversation_statement_created',
				conversationId: conversation.id,
				statementId: result.id
			}
		});
		redirect(
			303,
			`/o/${encodeURIComponent(organization.slug)}/admin/conversations/${encodeURIComponent(conversation.slug)}/statements/${encodeURIComponent(result.id)}`
		);
	}
};
