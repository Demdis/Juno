import type {
	PublicReportResult,
	PublicReportStatementResult,
	PublicReportVoteBreakdown
} from '$lib/public-report/contracts';

export const CONVERSATION_AGGREGATE_EXPORT_SCHEMA_VERSION = 1 as const;

export type ConversationAggregateExport = {
	kind: 'conversation-aggregate-analysis';
	schemaVersion: typeof CONVERSATION_AGGREGATE_EXPORT_SCHEMA_VERSION;
	organization: {
		slug: string;
	};
	conversation: {
		slug: string;
		title: string;
	};
	analysis: {
		resultId: string;
		voteVersion: number;
		generatedAt: string;
	};
	summary: PublicReportResult['summary'];
	clusters: Array<{
		id: string;
		label: string;
		participantCount: number;
	}>;
	statementResults: PublicReportResult['statementResults'];
	statements: PublicReportResult['statements'];
};

type ConversationAggregateExportInput = {
	organization: { slug: string };
	conversation: { slug: string; title: string };
	report: PublicReportResult;
};

export function createConversationAggregateExport({
	organization,
	conversation,
	report
}: ConversationAggregateExportInput): ConversationAggregateExport {
	return {
		kind: 'conversation-aggregate-analysis',
		schemaVersion: CONVERSATION_AGGREGATE_EXPORT_SCHEMA_VERSION,
		organization: { slug: organization.slug },
		conversation: {
			slug: conversation.slug,
			title: conversation.title
		},
		analysis: {
			resultId: report.resultId,
			voteVersion: report.voteVersion,
			generatedAt: report.generatedAt
		},
		summary: report.summary,
		clusters: report.clusters.map(({ id, label, participantCount }) => ({
			id,
			label,
			participantCount
		})),
		statementResults: report.statementResults,
		statements: report.statements
	};
}

export function serializeConversationAggregateExportJson(data: ConversationAggregateExport) {
	return `${JSON.stringify(data, null, 2)}\n`;
}

const csvHeaders = [
	'schema_version',
	'organization_slug',
	'conversation_slug',
	'conversation_title',
	'result_id',
	'vote_version',
	'generated_at',
	'statement_id',
	'statement_number',
	'statement_language',
	'statement_text',
	'consensus_rank',
	'scope',
	'group_id',
	'group_label',
	'agree',
	'disagree',
	'skip',
	'total'
] as const;

const escapeSpreadsheetFormula = (value: string) =>
	/^\s*[=+\-@]/.test(value) ? `'${value}` : value;

const csvCell = (value: string | number | null) => {
	const text = typeof value === 'string' ? escapeSpreadsheetFormula(value) : String(value ?? '');
	return `"${text.replaceAll('"', '""')}"`;
};

const localizedStatementTexts = (statement: PublicReportStatementResult) => {
	const localized = new Map<string, string>();
	localized.set(statement.originalLanguage, statement.text);
	for (const translation of statement.translations) {
		if (!localized.has(translation.language)) localized.set(translation.language, translation.text);
	}
	return [...localized].map(([language, text]) => ({ language, text }));
};

const csvRow = (
	data: ConversationAggregateExport,
	statement: PublicReportStatementResult,
	localized: { language: string; text: string },
	scope: 'overall' | 'group',
	group: { id: string; label: string } | null,
	votes: PublicReportVoteBreakdown
) =>
	[
		data.schemaVersion,
		data.organization.slug,
		data.conversation.slug,
		data.conversation.title,
		data.analysis.resultId,
		data.analysis.voteVersion,
		data.analysis.generatedAt,
		statement.statementId,
		statement.statementNumber,
		localized.language,
		localized.text,
		statement.consensusRank,
		scope,
		group?.id ?? null,
		group?.label ?? null,
		votes.agree,
		votes.disagree,
		votes.skip,
		votes.agree + votes.disagree + votes.skip
	]
		.map(csvCell)
		.join(',');

export function serializeConversationAggregateExportCsv(data: ConversationAggregateExport) {
	const rows = [csvHeaders.map(csvCell).join(',')];
	for (const statement of data.statements) {
		for (const localized of localizedStatementTexts(statement)) {
			rows.push(csvRow(data, statement, localized, 'overall', null, statement.overall));
			for (const group of statement.groups) {
				rows.push(
					csvRow(
						data,
						statement,
						localized,
						'group',
						{ id: group.clusterId, label: group.label },
						group
					)
				);
			}
		}
	}
	return `${rows.join('\r\n')}\r\n`;
}

export function conversationAggregateExportFilename(
	conversationSlug: string,
	extension: 'json' | 'csv'
) {
	const safeSlug = conversationSlug
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, '-')
		.replace(/^-|-$/g, '');
	return `${safeSlug || 'conversation'}-analysis.${extension}`;
}
