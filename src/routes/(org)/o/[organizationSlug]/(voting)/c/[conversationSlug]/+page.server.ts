import { conversationLanguageOptions } from '$lib/conversation-languages';
import { applyConversationLiveSnapshot } from '$lib/conversation-voting/live-state';
import { selectPreferredLanguage } from '$lib/language-preference';
import { getConversationLiveSnapshot } from '$lib/server/conversation-live-state';
import { resolveConversationParticipation } from '$lib/server/conversation-participation';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const participation = await resolveConversationParticipation(event, {
		organizationSlug: event.params.organizationSlug,
		conversationSlug: event.params.conversationSlug
	});

	const [state, liveSnapshot] = await Promise.all([
		participation.repository.getState(participation.conversation, participation.participantId),
		getConversationLiveSnapshot(
			event.platform!.caches.default,
			participation.repository,
			participation.conversation,
			participation.participantId
		)
	]);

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
		conversation: {
			id: participation.conversation.id,
			slug: participation.conversation.slug,
			title: participation.conversation.title,
			defaultLanguage: participation.conversation.defaultLanguage,
			votingContent: participation.conversation.votingContent,
			languages: conversationLanguageOptions.filter((language) =>
				configuredLanguageCodes.includes(language.code)
			),
			participantStatementsEnabled:
				participation.conversation.status === 'open' &&
				participation.conversation.participantStatementsEnabled
		},
		state: applyConversationLiveSnapshot(state, liveSnapshot)
	};
};
