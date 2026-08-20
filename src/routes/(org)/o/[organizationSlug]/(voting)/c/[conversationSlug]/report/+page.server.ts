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
	if (participation.conversation.accessMode === 'private') {
		error(404, m.conversation_public_report_not_found());
	}

	const configuredLanguages = [
		participation.conversation.defaultLanguage,
		...participation.conversation.additionalLanguages
	];
	const uiLanguage = selectPreferredLanguage(
		participation.conversation.preferredLanguages ?? [],
		configuredLanguages,
		participation.conversation.defaultLanguage
	);

	return {
		uiLanguage,
		conversation: {
			slug: participation.conversation.slug,
			title: participation.conversation.title
		}
	};
};
