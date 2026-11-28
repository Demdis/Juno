import { conversationLanguageOptions } from '$lib/conversation-languages';
import { applyConversationLiveSnapshot } from '$lib/conversation-voting/live-state';
import { selectPreferredLanguage } from '$lib/language-preference';
import {
	loadPersonalizedClusterMap,
	loadPublishedClusterStatementResults
} from '$lib/server/conversation-live';
import { getConversationLiveSnapshot } from '$lib/server/conversation-live-state';
import { resolveConversationParticipation } from '$lib/server/conversation-participation';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const participation = await resolveConversationParticipation(
		event,
		{
			organizationSlug: event.params.organizationSlug,
			conversationSlug: event.params.conversationSlug
		},
		{ includeVotingContent: true }
	);

	const { authorization } = createRequestOrganizationsContext(event);
	const [state, clusterMap, clusterStatementResults, canModerate] = await Promise.all([
		participation.repository.getState(participation.conversation, participation.participantId, {
			permanentUser: participation.permanentUser
		}),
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
		),
		authorization.hasConversationPermission(
			participation.conversation.organizationId,
			participation.conversation.id,
			{ statement: ['moderate'] }
		)
	]);
	const liveSnapshot = await getConversationLiveSnapshot(
		event.platform!.caches.default,
		participation.repository,
		participation.conversation,
		participation.participantId,
		{ clusterMap, clusterStatementResults }
	);

	const configuredLanguageCodes = [
		participation.conversation.defaultLanguage,
		...participation.conversation.additionalLanguages
	];
	const uiLanguage = selectPreferredLanguage(
		participation.conversation.preferredLanguages ?? [],
		configuredLanguageCodes,
		participation.conversation.defaultLanguage
	);

	return {
		uiLanguage,
		// A new decorative hero arrangement per visit, shared by the server and browser render.
		heroPatternSeed: Math.random(),
		feedbackEnabled: Boolean(event.locals.user && !event.locals.user.isAnonymous),
		administrationHref: canModerate
			? `/o/${encodeURIComponent(participation.organization.slug)}/admin/conversations/${encodeURIComponent(participation.conversation.slug)}`
			: null,
		conversation: {
			id: participation.conversation.id,
			slug: participation.conversation.slug,
			title: participation.conversation.title,
			coverImage: participation.conversation.coverImage,
			defaultLanguage: participation.conversation.defaultLanguage,
			votingContent: participation.conversation.votingContent,
			languages: conversationLanguageOptions.filter((language) =>
				configuredLanguageCodes.includes(language.code)
			),
			participantStatementsEnabled:
				participation.conversation.status === 'open' &&
				participation.conversation.participantStatementsEnabled,
			butterflyEnabled: participation.conversation.butterflyEnabled,
			authenticationRequired: participation.conversation.authenticationRequired,
			publicReportAvailable: participation.conversation.accessMode !== 'private'
		},
		state: applyConversationLiveSnapshot(state, liveSnapshot),
		clusterMap: liveSnapshot.clusterMap,
		clusterStatementResults: liveSnapshot.clusterStatementResults
	};
};
