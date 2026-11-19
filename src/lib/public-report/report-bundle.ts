import type { FilterableFlowCard } from '$lib/conversation-flow/card-answer-filter';
import {
	createConversationAggregateExport,
	serializeConversationAggregateExportCsv,
	serializeConversationAggregateExportJson
} from '$lib/conversation-report-export';
import type { PublicReportResult } from '$lib/public-report/contracts';

/**
 * Builds the text side of a report's "Download all" bundle: a readable README, the existing
 * aggregate CSV/JSON exports, and — only when the server authorized it — the analysis
 * configuration. Chart images are captured in the browser and added next to these files.
 *
 * The README and configuration stay English like the aggregate exports. The README describes only
 * what the page the bundle was downloaded from already shows.
 */

export const REPORT_BUNDLE_SCHEMA_VERSION = 1 as const;

export type AnalysisConfiguration = {
	sourceIds?: string[];
	channels?: string[];
	statementWeights?: { statementId: string; weight: number }[];
	cardAnswerFilters?: { flowCardId: string; values?: string[]; includeOther?: boolean }[];
};

export type AnalysisConfigurationOptions = {
	sources: { id: string; name: string }[];
	statements: { id: string; number: number; body: string }[];
	flowCards: FilterableFlowCard[];
};

export type DescribedAnalysisConfiguration = {
	sources: { id: string; name: string | null }[];
	channels: string[];
	cardAnswerConditions: {
		flowCardId: string;
		cardNumber: number | null;
		card: string | null;
		kind: string | null;
		answers: { value: string; label: string }[];
		includesOther: boolean;
		otherLabel: string | null;
	}[];
	statementWeights: {
		statementId: string;
		statementNumber: number | null;
		statement: string | null;
		weight: number;
	}[];
};

/** Resolves configuration IDs into names/labels. Unknown IDs are kept with `null` labels. */
export function describeAnalysisConfiguration(
	configuration: AnalysisConfiguration,
	options: AnalysisConfigurationOptions,
	agreementLabel: (value: string) => string
): DescribedAnalysisConfiguration {
	const sources = new Map(options.sources.map((source) => [source.id, source]));
	const statements = new Map(options.statements.map((statement) => [statement.id, statement]));
	const cards = new Map(options.flowCards.map((card) => [card.id, card]));
	return {
		sources: (configuration.sourceIds ?? []).map((id) => ({
			id,
			name: sources.get(id)?.name ?? null
		})),
		channels: configuration.channels ?? [],
		cardAnswerConditions: (configuration.cardAnswerFilters ?? []).map((filter) => {
			const card = cards.get(filter.flowCardId);
			const labels = new Map(card?.values.map((value) => [value.value, value.label]));
			return {
				flowCardId: filter.flowCardId,
				cardNumber: card?.number ?? null,
				card: card ? card.title || null : null,
				kind: card?.kind ?? null,
				answers: (filter.values ?? []).map((value) => ({
					value,
					label: labels.get(value) ?? (card?.kind === 'agreement' ? agreementLabel(value) : value)
				})),
				includesOther: Boolean(filter.includeOther),
				otherLabel: card?.otherLabel ?? null
			};
		}),
		statementWeights: (configuration.statementWeights ?? [])
			.map(({ statementId, weight }) => {
				const statement = statements.get(statementId);
				return {
					statementId,
					statementNumber: statement?.number ?? null,
					statement: statement?.body ?? null,
					weight
				};
			})
			.toSorted(
				(left, right) =>
					(left.statementNumber ?? Number.MAX_SAFE_INTEGER) -
					(right.statementNumber ?? Number.MAX_SAFE_INTEGER)
			)
	};
}

/** Where a bundle was downloaded from. Exploratory runs carry their frozen run metadata. */
export type ReportBundleSource =
	| { kind: 'public-report' }
	| { kind: 'saved-report' }
	| { kind: 'analysis' }
	| {
			kind: 'exploratory-run';
			run: {
				id: string;
				status: string;
				requestedAt: string;
				completedAt: string | null;
				targetInputVersion: number;
				targetVoteVersion: number;
			};
	  };

/**
 * Analysis configuration for the bundle. Pages pass it only when their server load returned it,
 * which happens only for callers with `report:edit`; public bundles never carry it.
 */
export type ReportBundleConfiguration = {
	schemaVersion: number;
	revision: number | null;
	configuration: AnalysisConfiguration;
	described: DescribedAnalysisConfiguration;
};

export type ReportBundleChart = { path: string; title: string };

/** Optional parts a viewer chose for the bundle. configuration.json stays server-gated. */
export type ReportBundleParts = { data: boolean; readme: boolean };

export type ReportBundleInput = {
	source: ReportBundleSource;
	organization: { slug: string };
	conversation: { slug: string; title: string };
	configuration: ReportBundleConfiguration | null;
	report: PublicReportResult;
	charts: ReportBundleChart[];
	exportedAt: Date;
	/** Defaults to every part. */
	parts?: ReportBundleParts;
	/** Language the chart images were rendered in. */
	chartLanguage?: string;
};

/** Context a page supplies; the report, chart list, and export time are filled in when exporting. */
export type ReportBundleContext = Omit<
	ReportBundleInput,
	'report' | 'charts' | 'exportedAt' | 'parts' | 'chartLanguage'
>;

const allParts: ReportBundleParts = { data: true, readme: true };

const line = (label: string, value: string | number) => `${label}: ${value}`;
const day = (value: string) => value.slice(0, 10);
const isAdministrative = (source: ReportBundleSource) =>
	source.kind === 'analysis' || source.kind === 'exploratory-run';

const sourceTitle: Record<ReportBundleSource['kind'], string> = {
	'public-report': 'Report',
	'saved-report': 'Report',
	analysis: 'Analysis',
	'exploratory-run': 'Custom analysis'
};

function configurationLines(configuration: ReportBundleConfiguration): string[] {
	const { described } = configuration;
	const lines = [
		configuration.revision === null
			? 'Configuration'
			: `Configuration (revision ${configuration.revision})`
	];
	lines.push(
		described.sources.length > 0
			? '  Sources (participants who arrived through any of):'
			: '  Sources: all participants'
	);
	for (const source of described.sources) lines.push(`    - ${source.name ?? source.id}`);
	if (described.channels.length > 0) {
		lines.push(
			described.sources.length > 0
				? '  Channels (through any of, under a selected source):'
				: '  Channels (participants who arrived through any of):'
		);
		for (const channel of described.channels) lines.push(`    - ${channel}`);
	}
	if (described.cardAnswerConditions.length === 0) {
		lines.push('  Answer conditions: none');
	} else {
		lines.push('  Answer conditions (every condition must match):');
		for (const condition of described.cardAnswerConditions) {
			const answers = condition.answers.map(({ label }) => label);
			if (condition.includesOther) answers.push(`${condition.otherLabel ?? 'Other'} (any text)`);
			const card = condition.cardNumber
				? `Card #${condition.cardNumber}${condition.card ? ` “${condition.card}”` : ''}`
				: condition.flowCardId;
			lines.push(`    - ${card}: any of ${answers.join(', ')}`);
		}
	}
	if (described.statementWeights.length === 0) {
		lines.push('  Statement weights: all 1×');
	} else {
		lines.push('  Statement weights:');
		for (const weight of described.statementWeights) {
			const number = weight.statementNumber ? `#${weight.statementNumber}` : weight.statementId;
			lines.push(`    - ${number} ${weight.weight}× ${weight.statement ?? ''}`.trimEnd());
		}
	}
	return lines;
}

/** Human-readable summary placed at the root of the bundle. */
export function reportBundleReadme(input: ReportBundleInput): string {
	const { report, source } = input;
	const { summary } = report;
	const lines = [`${sourceTitle[source.kind]} – ${input.conversation.title}`, ''];
	if (source.kind === 'exploratory-run') {
		lines.push(
			line('Analysis run', source.run.id),
			line('Requested', source.run.requestedAt),
			line('Completed', source.run.completedAt ?? '—'),
			line('Vote version cutoff', source.run.targetVoteVersion),
			line('Analysis input version cutoff', source.run.targetInputVersion)
		);
	}
	lines.push(
		line('Started', day(summary.startedAt)),
		...(summary.closedAt ? [line('Closed', day(summary.closedAt))] : []),
		line('Result generated', report.generatedAt),
		line('Exported', input.exportedAt.toISOString()),
		...(input.chartLanguage && input.charts.length > 0
			? [line('Chart language', input.chartLanguage)]
			: []),
		'',
		'Result',
		line('  Participants', summary.participantCount),
		...(isAdministrative(source)
			? [line('  Clustered participants', summary.participantsClustered)]
			: []),
		line('  Statements', summary.statementCount),
		line('  Votes', summary.voteCount),
		line('  Opinion groups', summary.clusterCount)
	);
	if (input.configuration) lines.push('', ...configurationLines(input.configuration));
	lines.push('', 'Files');
	if (input.configuration) {
		lines.push('  configuration.json – analysis configuration and resolved labels');
	}
	if ((input.parts ?? allParts).data) {
		lines.push('  statements.csv – statement vote counts overall and per opinion group');
		lines.push('  analysis.json – complete aggregate analysis result');
	}
	for (const chart of input.charts) lines.push(`  ${chart.path} – ${chart.title}`);
	return `${lines.join('\n')}\n`;
}

export function reportBundleConfigurationJson(
	input: ReportBundleInput & { configuration: ReportBundleConfiguration }
): string {
	return `${JSON.stringify(
		{
			kind: 'report-bundle-configuration',
			schemaVersion: REPORT_BUNDLE_SCHEMA_VERSION,
			source: input.source.kind,
			exportedAt: input.exportedAt.toISOString(),
			conversation: input.conversation,
			...(input.source.kind === 'exploratory-run' ? { run: input.source.run } : {}),
			result: {
				resultId: input.report.resultId,
				voteVersion: input.report.voteVersion,
				generatedAt: input.report.generatedAt,
				summary: input.report.summary
			},
			configurationSchemaVersion: input.configuration.schemaVersion,
			configurationRevision: input.configuration.revision,
			configuration: input.configuration.configuration,
			resolvedConfiguration: input.configuration.described,
			charts: input.charts
		},
		null,
		2
	)}\n`;
}

/** Text files of the bundle, keyed by archive path. */
export function reportBundleTextFiles(input: ReportBundleInput): Record<string, string> {
	const parts = input.parts ?? allParts;
	const { configuration } = input;
	const files: Record<string, string> = {};
	if (parts.readme) files['README.txt'] = reportBundleReadme(input);
	if (configuration) {
		files['configuration.json'] = reportBundleConfigurationJson({ ...input, configuration });
	}
	if (parts.data) {
		const aggregate = createConversationAggregateExport({
			organization: input.organization,
			conversation: input.conversation,
			report: input.report
		});
		files['statements.csv'] = serializeConversationAggregateExportCsv(aggregate);
		files['analysis.json'] = serializeConversationAggregateExportJson(aggregate);
	}
	return files;
}
