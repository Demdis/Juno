import { conversationLanguageOptions } from '$lib/conversation-languages';
import * as m from '$lib/paraglide/messages';
import { canViewConversationReport } from '$lib/server/conversation-report-access';
import {
	loadPublishedUnpersonalizedPublicReport,
	loadUnpersonalizedPublicReportForResult
} from '$lib/server/conversation-live';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	event.setHeaders({
		'cache-control': 'private, no-store',
		'x-robots-tag': 'noindex, nofollow',
		'referrer-policy': 'no-referrer'
	});
	const { organization } = await event.parent();
	const { authorization, reports } = createRequestOrganizationsContext(event);
	const resolved = await reports.resolveForViewing(
		organization.id,
		event.params.conversationSlug,
		event.params.reportLocator
	);
	if (!resolved) error(404, m.conversation_public_report_not_found());
	if (
		!(await canViewConversationReport(
			resolved.visibility,
			authorization,
			organization.id,
			resolved.conversationId
		))
	) {
		error(404, m.conversation_public_report_not_found());
	}

	const configuredLanguages = [resolved.defaultLanguage, ...resolved.additionalLanguages];
	const report = resolved.usesCanonicalAnalysis
		? await loadPublishedUnpersonalizedPublicReport(
				event.platform!.env,
				organization.id,
				resolved.conversationId
			)
		: resolved.activeResultId
			? await loadUnpersonalizedPublicReportForResult(
					event.platform!.env,
					organization.id,
					resolved.conversationId,
					resolved.activeResultId
				)
			: null;
	return {
		conversation: {
			title: resolved.title,
			defaultLanguage: resolved.defaultLanguage,
			reportContent: resolved.reportContent,
			languages: conversationLanguageOptions.filter((language) =>
				configuredLanguages.includes(language.code)
			)
		},
		report
	};
};
