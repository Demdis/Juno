import * as m from '$lib/paraglide/messages';
import { resolveStatementRejection } from '$lib/statement-rejection';
import { conversationLiveTopics } from '$lib/server/conversation-live';
import {
	isConversationLifecycleStatus,
	type ConversationLifecycleTarget
} from '$lib/server/repositories/organizations';
import {
	createRequestOrganizationsContext,
	createRequestOrganizationsRepository
} from '$lib/server/repositories/request-organizations';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

type ActivityEvent = { at: Date; kind: 'statement' | 'vote' | 'participant' };

const createActivityTimeline = (
	conversationCreatedAt: Date,
	activity: {
		statementCreatedAt: Date[];
		voteCastAt: Date[];
		participantFirstSubmittedAt: Date[];
	}
) => {
	const events: ActivityEvent[] = [
		...activity.statementCreatedAt.map((at) => ({ at, kind: 'statement' as const })),
		...activity.voteCastAt.map((at) => ({ at, kind: 'vote' as const })),
		...activity.participantFirstSubmittedAt.map((at) => ({ at, kind: 'participant' as const }))
	].sort((left, right) => left.at.getTime() - right.at.getTime());
	if (events.length === 0) return [];

	let statements = 0;
	let votes = 0;
	let participants = 0;
	const timeline = [{ at: conversationCreatedAt.getTime(), statements, votes, participants }];
	for (let index = 0; index < events.length;) {
		const timestamp = events[index].at.getTime();
		while (index < events.length && events[index].at.getTime() === timestamp) {
			if (events[index].kind === 'statement') statements += 1;
			else if (events[index].kind === 'vote') votes += 1;
			else participants += 1;
			index += 1;
		}
		timeline.push({ at: timestamp, statements, votes, participants });
	}

	return timeline;
};

export const load: PageServerLoad = async (event) => {
	const { organization, conversation, conversationPermissions, permissions } = await event.parent();
	const repository = createRequestOrganizationsRepository(event);
	const sourcesRepository = createRequestOrganizationsContext(event).sources;
	const [pendingStatements, statements, activity, activeSources, sourceSummary] = await Promise.all(
		[
			conversationPermissions.canModerate
				? repository.listPendingStatements(organization.id, conversation.id)
				: Promise.resolve([]),
			conversationPermissions.canReadStatements
				? repository.listStatements(organization.id, conversation.id)
				: Promise.resolve([]),
			repository.listConversationActivity(organization.id, conversation.id),
			permissions.canReadSources
				? sourcesRepository.list(organization.id, { status: 'active' })
				: Promise.resolve([]),
			permissions.canReadSources
				? repository.listConversationSourceSummary(organization.id, conversation.id)
				: Promise.resolve([])
		]
	);

	return {
		activeSources: activeSources.map(({ id, name, slug }) => ({ id, name, slug })),
		activityTimeline: createActivityTimeline(new Date(conversation.createdAt), activity),
		sourceSummary,
		pendingStatements: pendingStatements.map((statement) => ({
			...statement,
			createdAt: statement.createdAt.toISOString(),
			moderation: statement.moderation
				? {
						...statement.moderation,
						assessedAt: statement.moderation.assessedAt.toISOString()
					}
				: null
		})),
		pendingStatementList: statements
			.filter((statement) => statement.status === 'draft')
			.map((statement) => ({
				...statement,
				createdAt: statement.createdAt.toISOString(),
				moderation: statement.moderation
					? {
							...statement.moderation,
							assessedAt: statement.moderation.assessedAt.toISOString()
						}
					: null
			}))
	};
};

const transitionConversation =
	(status: ConversationLifecycleTarget) => async (event: RequestEvent) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());
		const conversation = await repository.findConversationBySlug(
			organization.id,
			event.params.conversationSlug
		);
		if (!conversation) error(404, m.organization_admin_conversation_not_found());

		const formData = await event.request.formData();
		const expectedStatus = String(formData.get('expectedStatus') ?? '');
		const expectedUpdatedAt = new Date(String(formData.get('expectedUpdatedAt') ?? ''));
		if (
			!isConversationLifecycleStatus(expectedStatus) ||
			Number.isNaN(expectedUpdatedAt.getTime())
		) {
			return fail(400, {
				lifecycleMessage: m.conversation_admin_lifecycle_state_changed()
			});
		}

		const result = await repository.transitionConversationStatus({
			organizationId: organization.id,
			conversationId: conversation.id,
			status,
			expectedStatus,
			expectedUpdatedAt
		});
		if (result.status === 'not-found') error(404, m.organization_admin_conversation_not_found());
		if (result.status === 'invalid-transition') {
			return fail(409, { lifecycleMessage: m.conversation_admin_lifecycle_state_changed() });
		}
		if (result.status === 'conflict') {
			return fail(409, {
				lifecycleMessage: m.conversation_admin_lifecycle_conflict()
			});
		}

		if (result.statusAfter === 'open') {
			const { eligibility } = conversationLiveTopics(organization.id, conversation.id);
			event.locals.services.liveUpdates.invalidate(eligibility);
		}
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			conversation: { id: conversation.id, operation: 'transition-status' },
			outcome: { statusBefore: result.statusBefore, statusAfter: result.statusAfter }
		});
		return { lifecycleChanged: true };
	};

export const actions: Actions = {
	open: transitionConversation('open'),
	close: transitionConversation('closed'),
	draft: transitionConversation('draft'),

	approve: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());
		const conversation = await repository.findConversationBySlug(
			organization.id,
			event.params.conversationSlug
		);
		if (!conversation) error(404, m.organization_admin_conversation_not_found());

		const statementId = String((await event.request.formData()).get('statementId') ?? '').trim();
		if (!statementId || statementId.length > 256)
			return fail(400, { message: m.organization_admin_statement_invalid() });
		const statement = await repository.moderateStatement({
			organizationId: organization.id,
			conversationId: conversation.id,
			statementId,
			decision: 'published',
			rejectionType: null,
			rejectionComment: null
		});
		if (!statement)
			return fail(409, { message: m.organization_admin_statement_reviewed_already() });
		const { eligibility } = conversationLiveTopics(organization.id, conversation.id);
		event.locals.services.liveUpdates.invalidate(eligibility);

		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			conversation: { id: conversation.id, operation: 'moderate-statement' },
			outcome: { statementId, decision: 'published' }
		});
		return { success: true, decision: 'published' };
	},

	reject: async (event) => {
		const repository = createRequestOrganizationsRepository(event);
		const organization = await repository.findOrganizationBySlug(event.params.organizationSlug);
		if (!organization) error(404, m.organization_admin_settings_organization_not_found());
		const conversation = await repository.findConversationBySlug(
			organization.id,
			event.params.conversationSlug
		);
		if (!conversation) error(404, m.organization_admin_conversation_not_found());

		const formData = await event.request.formData();
		const statementId = String(formData.get('statementId') ?? '').trim();
		const rejection = resolveStatementRejection(
			String(formData.get('rejectionType') ?? ''),
			String(formData.get('rejectionComment') ?? '')
		);
		if (!statementId || statementId.length > 256)
			return fail(400, { message: m.organization_admin_statement_invalid() });
		if (!rejection) {
			return fail(400, { message: m.organization_admin_statement_rejection_required() });
		}

		const statement = await repository.moderateStatement({
			organizationId: organization.id,
			conversationId: conversation.id,
			statementId,
			decision: 'rejected',
			rejectionType: rejection.type,
			rejectionComment: rejection.value
		});
		if (!statement)
			return fail(409, { message: m.organization_admin_statement_reviewed_already() });

		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			conversation: { id: conversation.id, operation: 'moderate-statement' },
			outcome: { statementId, decision: 'rejected' }
		});
		return { success: true, decision: 'rejected' };
	}
};
