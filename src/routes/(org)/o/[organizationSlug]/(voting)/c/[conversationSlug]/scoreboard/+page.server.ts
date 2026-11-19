import { conversationLanguageOptions } from '$lib/conversation-languages';
import { selectPreferredLanguage } from '$lib/language-preference';
import * as m from '$lib/paraglide/messages';
import { resolveConversationParticipation } from '$lib/server/conversation-participation';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const participation = await resolveConversationParticipation(event, {
		organizationSlug: event.params.organizationSlug,
		conversationSlug: event.params.conversationSlug
	});
	const { conversation } = participation;
	if (conversation.accessMode === 'private')
		error(404, m.conversation_ambassador_scoreboard_not_found());

	const scoreboard = await participation.repository.findAmbassadorScoreboard(
		conversation.organizationId,
		conversation.id
	);
	if (!scoreboard) error(404, m.conversation_ambassador_scoreboard_not_found());

	const configuredLanguages = [conversation.defaultLanguage, ...conversation.additionalLanguages];
	return {
		uiLanguage: selectPreferredLanguage(
			conversation.preferredLanguages ?? [],
			configuredLanguages,
			conversation.defaultLanguage
		),
		feedbackEnabled: Boolean(event.locals.user && !event.locals.user.isAnonymous),
		conversation: {
			slug: conversation.slug,
			title: conversation.title,
			defaultLanguage: conversation.defaultLanguage,
			languages: conversationLanguageOptions.filter((language) =>
				configuredLanguages.includes(language.code)
			)
		},
		scoreboard: {
			highlightedCount: scoreboard.highlightedCount,
			content: scoreboard.content,
			ranking: scoreboard.ranking.map(({ name, votes }) => ({ name, votes }))
		}
	};
};
