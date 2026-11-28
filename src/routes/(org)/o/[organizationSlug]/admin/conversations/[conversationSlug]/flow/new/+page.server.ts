import * as m from '$lib/paraglide/messages';
import { parseOrganizationFlowCard } from '$lib/server/conversation-flow-card-config';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization } = await event.parent();
	await createRequestOrganizationsRepository(event).requirePermission(organization.id, {
		flow: ['manage']
	});
	return {};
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
		if (!conversation) error(404, m.conversation_admin_flow_conversation_not_found());

		const formData = await event.request.formData();
		const parsed = parseOrganizationFlowCard(formData);
		if (!parsed.success) return fail(400, { message: parsed.message });

		const placement = String(formData.get('placement') ?? 'fixed');
		const step = Number(formData.get('step'));
		const position = placement === 'ending' ? null : step - 1;
		if (position !== null && (!Number.isInteger(position) || position < 0 || position > 999)) {
			return fail(400, { message: m.conversation_admin_flow_step_range_error() });
		}
		if (
			position !== null &&
			(await repository.findCardAtPosition(organization.id, conversation.id, position))
		) {
			return fail(409, {
				message: m.conversation_admin_flow_step_occupied_error({ step: position + 1 })
			});
		}

		const cardId = await repository.createConversationFlowCard({
			organizationId: organization.id,
			conversationId: conversation.id,
			kind: parsed.kind,
			position,
			config: parsed.config
		});
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: { action: 'conversation_flow_card_created', conversationId: conversation.id, cardId }
		});

		redirect(
			303,
			`/o/${encodeURIComponent(organization.slug)}/admin/conversations/${encodeURIComponent(conversation.slug)}/flow?created=${encodeURIComponent(cardId)}`
		);
	}
};
