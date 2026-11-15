import { conversationLanguageOptions } from '$lib/conversation-languages';
import { selectPreferredLanguage } from '$lib/language-preference';
import * as m from '$lib/paraglide/messages';
import { loadPublishedPublicReport } from '$lib/server/conversation-live';
import { resolveConversationParticipation } from '$lib/server/conversation-participation';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const participation = await resolveConversationParticipation(
		event,
		{
			organizationSlug: event.params.organizationSlug,
			conversationSlug: event.params.conversationSlug
		},
		{ includeReportContent: true }
	);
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

	const report = await loadPublishedPublicReport(
		event.platform!.env,
		participation.conversation.organizationId,
		participation.conversation.id,
		participation.participantId
	);
	const canGenerateAiSummary = await createRequestOrganizationsContext(
		event
	).authorization.hasConversationPermission(
		participation.conversation.organizationId,
		participation.conversation.id,
		{ statement: ['moderate'] }
	);

	return {
		uiLanguage,
		feedbackEnabled: Boolean(event.locals.user && !event.locals.user.isAnonymous),
		conversation: {
			slug: participation.conversation.slug,
			title: participation.conversation.title,
			defaultLanguage: participation.conversation.defaultLanguage,
			reportContent: participation.conversation.reportContent,
			languages: conversationLanguageOptions.filter((language) =>
				configuredLanguages.includes(language.code)
			)
		},
		report,
		canGenerateAiSummary
	};
};
