import { conversationLanguageOptions } from '$lib/conversation-languages';
import * as m from '$lib/paraglide/messages';
import { canViewConversationReport } from '$lib/server/conversation-report-access';
import {
	loadPublishedUnpersonalizedPublicReport,
	loadUnpersonalizedPublicReportForResult
} from '$lib/server/conversation-live';
import { organizationDbFromEnv } from '$lib/server/db/env';
import { createAnalysisCardOutputRepository } from '$lib/server/repositories/analysis-card-output';
import { loadSavedReportBundleConfiguration } from '$lib/server/report-bundle-configuration';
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
	const context = createRequestOrganizationsContext(event);
	const { authorization, reports } = context;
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
	const [report, bundleConfiguration] = await Promise.all([
		resolved.usesCanonicalAnalysis
			? loadPublishedUnpersonalizedPublicReport(
					event.platform!.env,
					organization.id,
					resolved.conversationId
				)
			: resolved.activeResultId
				? loadUnpersonalizedPublicReportForResult(
						event.platform!.env,
						organization.id,
						resolved.conversationId,
						resolved.activeResultId
					)
				: Promise.resolve(null),
		// Only report editors receive the configuration for "Download all"; every other viewer,
		// including anonymous public viewers, gets null and a public-only bundle.
		loadSavedReportBundleConfiguration(
			context,
			organization.id,
			resolved.conversationId,
			resolved.reportId
		)
	]);
	// Output is presentation-only. Bind to the result actually rendered, never the
	// publication pointer or any result/card identifiers supplied in the URL.
	const cardOutput =
		report && resolved.outputCardIds.length
			? await createAnalysisCardOutputRepository(organizationDbFromEnv(event.platform!.env), {
					organizationId: organization.id,
					conversationId: resolved.conversationId,
					resultId: report.resultId
				}).read(resolved.outputCardIds)
			: null;
	return {
		bundleConfiguration,
		feedbackEnabled: Boolean(event.locals.user && !event.locals.user.isAnonymous),
		reportName: resolved.reportName,
		cardOutput,
		conversation: {
			slug: event.params.conversationSlug,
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
