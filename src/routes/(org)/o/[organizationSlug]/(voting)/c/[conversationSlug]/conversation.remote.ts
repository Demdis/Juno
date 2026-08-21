import { command, getRequestEvent, query } from '$app/server';
import {
	conversationLanguagePreferenceInputSchema,
	conversationLocatorSchema,
	participantStatementInputSchema,
	submitConversationCardInputSchema
} from '$lib/conversation-voting/schemas';
import { applyConversationLiveSnapshot } from '$lib/conversation-voting/live-state';
import * as m from '$lib/paraglide/messages';
import {
	conversationLiveTopics,
	loadPersonalizedClusterMap,
	loadPublishedClusterStatementResults
} from '$lib/server/conversation-live';
import { liveFromInvalidations } from '$lib/server/live-updates';
import { getConversationLiveSnapshot } from '$lib/server/conversation-live-state';
import {
	resolveConversationParticipation,
	setLanguagePreference
} from '$lib/server/conversation-participation';
import { traced } from '$lib/server/tracing';
import { error } from '@sveltejs/kit';

export const getConversationVotingState = query(conversationLocatorSchema, async (locator) => {
	const event = getRequestEvent();
	const participation = await resolveConversationParticipation(event, locator);
	const [state, clusterMap] = await Promise.all([
		participation.repository.getState(participation.conversation, participation.participantId, {
			permanentUser: participation.permanentUser
		}),
		loadPersonalizedClusterMap(
			event.platform!.env,
			participation.conversation.organizationId,
			participation.conversation.id,
			participation.participantId
		)
	]);
	const liveSnapshot = await getConversationLiveSnapshot(
		event.platform!.caches.default,
		participation.repository,
		participation.conversation,
		participation.participantId,
		{ clusterMap }
	);
	return applyConversationLiveSnapshot(state, liveSnapshot);
});

export const getConversationLiveState = query.live(
	conversationLocatorSchema,
	async function* (locator) {
		const event = getRequestEvent();
		let participation = await resolveConversationParticipation(event, locator);
		const topics = conversationLiveTopics(
			participation.conversation.organizationId,
			participation.conversation.id
		);
		const loadSnapshot = async (invalidation: unknown) => {
			// A live connection can outlast a session or membership change. Reauthorize and
			// refresh conversation metadata before sending every invalidated snapshot.
			if (invalidation) participation = await resolveConversationParticipation(event, locator);
			const [clusterMap, clusterStatementResults] = await Promise.all([
				loadPersonalizedClusterMap(
					event.platform!.env,
					participation.conversation.organizationId,
					participation.conversation.id,
					participation.participantId
				),
				loadPublishedClusterStatementResults(
					event.platform!.env,
					participation.conversation.organizationId,
					participation.conversation.id
				)
			]);
			const snapshot = await getConversationLiveSnapshot(
				event.platform!.caches.default,
				participation.repository,
				participation.conversation,
				participation.participantId,
				{ clusterMap, clusterStatementResults }
			);
			event.locals.log.set({
				conversation: {
					id: participation.conversation.id,
					operation: 'live-snapshot',
					clusterStatus: snapshot.clusterResult?.status ?? 'unavailable'
				},
				outcome: { activeParticipantCount: snapshot.activeParticipantCount }
			});
			return snapshot;
		};

		yield* liveFromInvalidations({
			bus: event.locals.services.liveUpdates,
			topics: [topics.activity, topics.publication],
			signal: event.request.signal,
			load: loadSnapshot
		});
	}
);

export const getConversationEligibilityUpdates = query.live(
	conversationLocatorSchema,
	async function* (locator) {
		const event = getRequestEvent();
		const participation = await resolveConversationParticipation(event, locator);
		const { eligibility } = conversationLiveTopics(
			participation.conversation.organizationId,
			participation.conversation.id
		);
		const connectionId = crypto.randomUUID();
		yield* liveFromInvalidations({
			bus: event.locals.services.liveUpdates,
			topics: [eligibility],
			signal: event.request.signal,
			load: async (invalidation) => {
				if (invalidation) await resolveConversationParticipation(event, locator);
				return `${connectionId}:${invalidation?.revision ?? 0}`;
			}
		});
	}
);

export const setConversationLanguagePreference = command(
	conversationLanguagePreferenceInputSchema,
	async ({ organizationSlug, conversationSlug, language }) => {
		const event = getRequestEvent();
		const participation = await resolveConversationParticipation(event, {
			organizationSlug,
			conversationSlug
		});
		const configuredLanguages = [
			participation.conversation.defaultLanguage,
			...participation.conversation.additionalLanguages
		];
		if (!configuredLanguages.includes(language)) {
			error(400, m.conversation_error_language_unavailable());
		}
		return { language: await setLanguagePreference(event, language) };
	}
);

export const submitParticipantStatement = command(
	participantStatementInputSchema,
	async ({ organizationSlug, conversationSlug, body }) => {
		const event = getRequestEvent();
		const participation = await resolveConversationParticipation(event, {
			organizationSlug,
			conversationSlug
		});
		const author =
			event.locals.user && !event.locals.user.isAnonymous
				? { name: event.locals.user.name, avatarUrl: event.locals.user.image ?? null }
				: undefined;
		const statement = await participation.repository.createParticipantStatement(
			participation.conversation,
			participation.participantId,
			body,
			author
		);
		if (!statement) error(403, m.conversation_error_participant_statements_disabled());
		if (participation.conversation.pendingStatementsVisible) {
			const { eligibility } = conversationLiveTopics(
				participation.conversation.organizationId,
				participation.conversation.id
			);
			event.locals.services.liveUpdates.invalidate(eligibility);
		}

		event.locals.log.set({
			conversation: { id: participation.conversation.id, operation: 'submit-statement' },
			outcome: { statementId: statement.id, status: 'draft' }
		});
		return statement;
	}
);

export const submitConversationCard = command(
	submitConversationCardInputSchema,
	async ({ organizationSlug, conversationSlug, ...submission }) => {
		const event = getRequestEvent();
		const participation = await traced('resolveConversationParticipation', 'function', () =>
			resolveConversationParticipation(event, {
				organizationSlug,
				conversationSlug
			})
		);
		const result = await traced('conversation.submit', 'db', () =>
			participation.repository.submit(
				participation.conversation,
				participation.participantId,
				submission,
				{ permanentUser: participation.permanentUser }
			)
		);
		if (submission.answer.kind === 'statement' && result.disposition === 'accepted') {
			const { activity } = conversationLiveTopics(
				participation.conversation.organizationId,
				participation.conversation.id
			);
			event.locals.services.liveUpdates.invalidate(activity);
		}
		event.locals.log.set({
			conversation: {
				id: participation.conversation.id,
				operation: 'submit-card',
				cardKind: submission.answer.kind
			},
			outcome: { disposition: result.disposition }
		});
		return result;
	}
);
