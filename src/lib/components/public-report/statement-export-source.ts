import {
	exportLocale,
	type ExportLanguageOption,
	type ExportValues,
	type StatementResultExportContent,
	type StatementResultExportSource
} from '$lib/components/export';
import { formatClusterLabel } from '$lib/components/voting/cluster-map';
import * as m from '$lib/paraglide/messages';
import type { PublicReportStatementResult } from '$lib/public-report/contracts';

export function statementTextForLanguage(statement: PublicReportStatementResult, language: string) {
	return (
		statement.translations.find((translation) => translation.language === language)?.text ??
		statement.text
	);
}

/**
 * Chart content for one export language: the statement's content translation (falling back to
 * the original text) with platform chrome rendered in the matching Paraglide locale. Custom
 * group labels are organization-authored and have no translations yet, so they stay as written.
 */
export function statementResultExportContent(
	statement: PublicReportStatementResult,
	language: string
): StatementResultExportContent {
	const locale = exportLocale(language);
	return {
		statement: statementTextForLanguage(statement, language),
		legend: {
			agree: m.conversation_export_legend_agreed({}, { locale }),
			disagree: m.conversation_export_legend_disagreed({}, { locale }),
			skip: m.conversation_export_legend_skipped({}, { locale })
		},
		consensus: {
			label: m.conversation_export_overall({}, { locale }),
			votes: statement.overall
		},
		groups: statement.groups.map((group) => ({
			id: group.clusterId,
			label: formatClusterLabel({ id: group.clusterId, label: group.label }, (id) =>
				m.conversation_cluster_group_label({ id }, { locale })
			),
			votes: {
				agree: group.agree,
				disagree: group.disagree,
				skip: group.skip
			}
		}))
	};
}

/** The per-statement chart source shared by single-chart exports and all-chart bundles. */
export function statementResultExportSource(
	statement: PublicReportStatementResult,
	options: {
		language: string;
		languages?: readonly ExportLanguageOption[];
		values?: ExportValues;
		logoUrl?: string | null;
		logoAlt?: string;
	}
): StatementResultExportSource {
	return {
		...statementResultExportContent(statement, options.language),
		id: statement.statementId,
		number: statement.statementNumber,
		filename: `statement-${statement.statementNumber}`,
		logoUrl: options.logoUrl ?? null,
		logoAlt: options.logoAlt ?? '',
		language: options.language,
		languages: options.languages,
		values: options.values,
		localize: (language) => statementResultExportContent(statement, language)
	};
}
