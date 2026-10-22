import * as m from '$lib/paraglide/messages';
import {
	createRequestOrganizationsContext,
	createRequestOrganizationsRepository
} from '$lib/server/repositories/request-organizations';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const parseMutation = (formData: FormData) => {
	const flowCardId = String(formData.get('flowCardId') ?? '');
	const expectedUpdatedAt = new Date(String(formData.get('expectedUpdatedAt') ?? ''));
	if (!flowCardId || Number.isNaN(expectedUpdatedAt.getTime())) return null;
	return { flowCardId, expectedUpdatedAt };
};

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const { repository, authorization } = createRequestOrganizationsContext(event);
	const flowCards = await repository.listConversationFlowCards(organization.id, conversation.id);
	const canReadParticipantData = await authorization.hasConversationPermission(
		organization.id,
		conversation.id,
		{ participantData: ['read'] }
	);
	const results = canReadParticipantData
		? await repository.listConversationFlowCardAnswerSummaries(organization.id, conversation.id)
		: null;

	return {
		historicalCards: results?.cards.filter((card) => card.status !== 'active') ?? [],
		flowCards: flowCards.map((card) => ({
			...card,
			createdAt: card.createdAt.toISOString(),
			updatedAt: card.updatedAt.toISOString()
		})),
		created: event.url.searchParams.has('created'),
		updated: event.url.searchParams.has('updated'),
		archived: event.url.searchParams.has('archived')
	};
};

export const actions: Actions = {
	archive: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());
		const conversation = await repository.findConversationBySlug(
			organization.id,
			event.params.conversationSlug
		);
		if (!conversation) error(404, m.conversation_admin_flow_conversation_not_found());
		const mutation = parseMutation(await event.request.formData());
		if (!mutation) return fail(400, { message: m.conversation_admin_flow_invalid_removal_error() });
		const result = await repository.archiveConversationFlowCard({
			organizationId: organization.id,
			conversationId: conversation.id,
			...mutation
		});
		if (result.status === 'not-found') error(404, m.conversation_admin_flow_card_not_found());
		if (result.status === 'stale') {
			return fail(409, { message: m.conversation_admin_flow_card_changed_error() });
		}
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: {
				action: 'conversation_flow_card_archived',
				conversationId: conversation.id,
				cardId: mutation.flowCardId
			}
		});
		redirect(303, `${event.url.pathname}?archived=${encodeURIComponent(mutation.flowCardId)}`);
	}
};
