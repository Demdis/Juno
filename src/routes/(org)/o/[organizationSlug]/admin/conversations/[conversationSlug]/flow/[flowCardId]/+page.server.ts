import * as m from '$lib/paraglide/messages';
import { parseOrganizationFlowCard } from '$lib/server/conversation-flow-card-config';
import {
	createRequestOrganizationsContext,
	createRequestOrganizationsRepository
} from '$lib/server/repositories/request-organizations';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { organization, conversation } = await event.parent();
	const { repository, authorization } = createRequestOrganizationsContext(event);
	const flowCard = await repository.findConversationFlowCardById(
		organization.id,
		conversation.id,
		event.params.flowCardId
	);
	if (!flowCard) {
		error(404, m.conversation_admin_flow_card_not_found());
	}

	const [canReadParticipantData, canManageFlow] = await Promise.all([
		authorization.hasConversationPermission(organization.id, conversation.id, {
			participantData: ['read']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, { flow: ['manage'] })
	]);
	const results = canReadParticipantData
		? await Promise.all([
				repository.listConversationFlowCardAnswers(organization.id, conversation.id, flowCard.id),
				repository.listConversationFlowCardAnswerSummaries(organization.id, conversation.id, {
					flowCardId: flowCard.id
				})
			])
		: null;

	return {
		canManageFlow,
		card: flowCard,
		summary: results?.[1].cards[0]?.summary ?? null,
		participantCount: results?.[1].participantCount ?? 0,
		answers:
			results && results[0].status !== 'not-found'
				? results[0].answers.map((answer) => ({
						...answer,
						answeredAt: answer.answeredAt.toISOString()
					}))
				: null,
		flowCard: {
			...flowCard,
			createdAt: flowCard.createdAt.toISOString(),
			updatedAt: flowCard.updatedAt.toISOString()
		}
	};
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
		await repository.requireConversationPermission(organization.id, conversation.id, {
			flow: ['manage']
		});
		const current = await repository.findConversationFlowCardById(
			organization.id,
			conversation.id,
			event.params.flowCardId
		);
		if (!current || current.status !== 'active') {
			error(404, m.conversation_admin_flow_card_not_found());
		}

		const formData = await event.request.formData();
		const parsed = parseOrganizationFlowCard(formData);
		if (!parsed.success) return fail(400, { message: parsed.message });
		if (parsed.kind !== current.kind) {
			return fail(400, { message: m.conversation_admin_flow_card_kind_change_error() });
		}
		const expectedUpdatedAt = new Date(String(formData.get('expectedUpdatedAt') ?? ''));
		if (Number.isNaN(expectedUpdatedAt.getTime())) {
			return fail(400, { message: m.conversation_admin_flow_card_revision_error() });
		}
		const placement = String(formData.get('placement') ?? 'fixed');
		const step = Number(formData.get('step'));
		const position = placement === 'ending' ? null : step - 1;
		if (position !== null && (!Number.isInteger(position) || position < 0 || position > 999)) {
			return fail(400, { message: m.conversation_admin_flow_step_range_error() });
		}

		const result = await repository.updateConversationFlowCard({
			organizationId: organization.id,
			conversationId: conversation.id,
			flowCardId: current.id,
			expectedUpdatedAt,
			kind: parsed.kind,
			position,
			config: parsed.config
		});
		if (result.status === 'not-found') error(404, m.conversation_admin_flow_card_not_found());
		if (result.status === 'kind-change') {
			return fail(400, { message: m.conversation_admin_flow_card_kind_change_error() });
		}
		if (result.status === 'locked') {
			return fail(400, { message: m.conversation_admin_flow_answered_lock_error() });
		}
		if (result.status === 'stale') {
			return fail(409, { message: m.conversation_admin_flow_card_changed_error() });
		}
		if (result.status === 'position-occupied') {
			return fail(409, {
				message: m.conversation_admin_flow_step_occupied_error({ step: (position ?? 0) + 1 })
			});
		}
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			outcome: {
				action: 'conversation_flow_card_updated',
				conversationId: conversation.id,
				cardId: current.id
			}
		});
		redirect(
			303,
			`/o/${encodeURIComponent(organization.slug)}/admin/conversations/${encodeURIComponent(conversation.slug)}/flow?updated=${encodeURIComponent(result.id)}`
		);
	}
};
