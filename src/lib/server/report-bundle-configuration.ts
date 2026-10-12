import * as m from '$lib/paraglide/messages';
import {
	describeAnalysisConfiguration,
	type AnalysisConfiguration,
	type AnalysisConfigurationOptions,
	type ReportBundleConfiguration
} from '$lib/public-report/report-bundle';
import type { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';

type RequestOrganizationsContext = ReturnType<typeof createRequestOrganizationsContext>;

const agreementLabel = (value: string) =>
	value === 'agree'
		? m.conversation_action_agree()
		: value === 'disagree'
			? m.conversation_action_disagree()
			: value === 'skip'
				? m.conversation_action_skip()
				: value;

/** Configuration labels for the bundle from already-loaded configuration options. */
export const reportBundleConfiguration = (
	input: {
		configuration: AnalysisConfiguration;
		schemaVersion: number;
		revision: number | null;
	},
	options: AnalysisConfigurationOptions
): ReportBundleConfiguration => ({
	schemaVersion: input.schemaVersion,
	revision: input.revision,
	configuration: input.configuration,
	described: describeAnalysisConfiguration(input.configuration, options, agreementLabel)
});

/**
 * Loads a saved report's configuration for its "Download all" bundle, or `null` when the caller
 * lacks `report:edit`. Public and read-only viewers never receive configuration; the decision is
 * made here on the server, never by the page.
 */
export const loadSavedReportBundleConfiguration = async (
	context: Pick<
		RequestOrganizationsContext,
		'authorization' | 'reports' | 'sources' | 'repository'
	>,
	organizationId: string,
	conversationId: string,
	reportId: string
): Promise<ReportBundleConfiguration | null> => {
	const canEdit = await context.authorization.hasConversationPermission(
		organizationId,
		conversationId,
		{ report: ['edit'] }
	);
	if (!canEdit) return null;
	const [report, canReadSources] = await Promise.all([
		context.reports.getReport(organizationId, conversationId, reportId),
		context.authorization.has(organizationId, { source: ['read'] })
	]);
	if (!report) return null;
	const [sources, statements, flowCards] = await Promise.all([
		canReadSources ? context.sources.list(organizationId) : Promise.resolve([]),
		context.repository.listStatements(organizationId, conversationId),
		context.repository.listReportFilterFlowCards(organizationId, conversationId)
	]);
	return reportBundleConfiguration(
		{
			configuration: report.configuration,
			schemaVersion: report.configurationSchemaVersion,
			revision: report.configurationRevision
		},
		{
			sources: sources.map(({ id, name }) => ({ id, name })),
			statements: statements.map(({ id, number, body }) => ({ id, number, body })),
			flowCards
		}
	);
};
