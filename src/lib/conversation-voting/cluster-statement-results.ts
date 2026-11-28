import { selectPreferredLanguage } from '$lib/language-preference';
import type {
	ClusterDefiningStatementGroup,
	ClusterStatementGroupStat,
	ConsensusStatementResult,
	ConversationClusterStatementResults,
	GroupDefiningStatementResult
} from './contracts';

export const CLUSTER_STATEMENT_DISPLAY_COUNT = 3;

export type ClusterStatementClusterRow = {
	id: string;
	label: string;
};

export type ClusterStatementMetricRow = {
	statementId: string;
	body: string;
	originalLanguage?: string;
	meanAgreementPercentage: number;
	consensusPoints: number;
	consensusRank: number;
	polarizationMeasurement: number;
};

export type ClusterStatementAggregateRow = {
	clusterId: string;
	statementId: string;
	agreementPercentage: number;
	skipPercentage?: number;
	clusterDefiningPosCoefficient: number;
	clusterDefiningNegCoefficient: number;
	clusterDefiningSkipCoefficient?: number;
};

export type AssembleClusterStatementResultsInput = {
	resultId: string;
	voteVersion: number;
	generatedAt: string;
	clusters: ClusterStatementClusterRow[];
	metrics: ClusterStatementMetricRow[];
	aggregates: ClusterStatementAggregateRow[];
	limit?: number;
};

function compareIds(left: string, right: string) {
	return left.localeCompare(right, 'en');
}

function groupStatsForStatement(
	clusters: ClusterStatementClusterRow[],
	aggregatesByStatement: Map<string, ClusterStatementAggregateRow[]>,
	statementId: string
): ClusterStatementGroupStat[] {
	const rows = aggregatesByStatement.get(statementId) ?? [];
	const percentageByCluster = new Map(rows.map((row) => [row.clusterId, row.agreementPercentage]));
	const aggregateByCluster = new Map(rows.map((row) => [row.clusterId, row]));
	return clusters.map((cluster) => {
		const aggregate = aggregateByCluster.get(cluster.id);
		return {
			clusterId: cluster.id,
			label: cluster.label,
			percentage: percentageByCluster.get(cluster.id) ?? 0,
			...(aggregate?.skipPercentage === undefined
				? {}
				: { skipPercentage: aggregate.skipPercentage })
		};
	});
}

function selectGroupDefiningRows(
	clusters: ClusterStatementClusterRow[],
	aggregates: ClusterStatementAggregateRow[],
	limit: number
) {
	const selected = new Map<string, ClusterStatementAggregateRow[]>();
	for (const cluster of clusters) selected.set(cluster.id, []);

	const hasDefiningSignal = (row: ClusterStatementAggregateRow) =>
		row.clusterDefiningPosCoefficient > 0 ||
		row.clusterDefiningNegCoefficient > 0 ||
		(row.clusterDefiningSkipCoefficient ?? 0) > 0;
	const definingScore = (row: ClusterStatementAggregateRow) =>
		Math.abs(row.clusterDefiningPosCoefficient) +
		Math.abs(row.clusterDefiningNegCoefficient) +
		0.25 * Math.abs(row.clusterDefiningSkipCoefficient ?? 0);
	const usedStatements = new Set<string>();
	const ranked = aggregates.filter(hasDefiningSignal).toSorted((left, right) => {
		const rightScore = definingScore(right);
		const leftScore = definingScore(left);
		return rightScore - leftScore || compareIds(left.statementId, right.statementId);
	});

	for (const row of ranked) {
		if (usedStatements.has(row.statementId)) continue;
		const current = selected.get(row.clusterId);
		if (!current || current.length >= limit) continue;
		current.push(row);
		usedStatements.add(row.statementId);
	}

	// Prefer unique statements across groups, but do not leave a group empty when its
	// only displayable defining statement also defines another group.
	for (const cluster of clusters) {
		const current = selected.get(cluster.id);
		if (!current || current.length >= limit) continue;
		for (const row of ranked) {
			if (row.clusterId !== cluster.id) continue;
			if (current.some((selectedRow) => selectedRow.statementId === row.statementId)) continue;
			current.push(row);
			if (current.length >= limit) break;
		}
	}

	return selected;
}

export function assembleClusterStatementResults(
	input: AssembleClusterStatementResultsInput
): ConversationClusterStatementResults | null {
	if (input.clusters.length === 0) return null;

	const limit = Math.max(1, input.limit ?? CLUSTER_STATEMENT_DISPLAY_COUNT);
	const clusters = [...input.clusters].toSorted((left, right) => compareIds(left.id, right.id));
	const aggregatesByStatement = new Map<string, ClusterStatementAggregateRow[]>();
	for (const row of input.aggregates) {
		const current = aggregatesByStatement.get(row.statementId) ?? [];
		current.push(row);
		aggregatesByStatement.set(row.statementId, current);
	}

	const consensusStatements: ConsensusStatementResult[] = [...input.metrics]
		.filter((metric) => metric.polarizationMeasurement < 1)
		.toSorted(
			(left, right) =>
				left.consensusRank - right.consensusRank || compareIds(left.statementId, right.statementId)
		)
		.slice(0, limit)
		.map((metric) => ({
			statementId: metric.statementId,
			text: metric.body,
			originalLanguage: metric.originalLanguage,
			translations: [],
			meanAgreementPercentage: metric.meanAgreementPercentage,
			consensusPoints: metric.consensusPoints,
			groups: groupStatsForStatement(clusters, aggregatesByStatement, metric.statementId)
		}));

	const metricByStatement = new Map(input.metrics.map((metric) => [metric.statementId, metric]));
	const displayableAggregates = input.aggregates.filter((row) =>
		metricByStatement.has(row.statementId)
	);
	const selectedByCluster = selectGroupDefiningRows(clusters, displayableAggregates, limit);
	const groups: ClusterDefiningStatementGroup[] = clusters.map((cluster) => ({
		clusterId: cluster.id,
		label: cluster.label,
		statements: (selectedByCluster.get(cluster.id) ?? []).flatMap((row) => {
			const metric = metricByStatement.get(row.statementId);
			if (!metric) return [];
			const statement: GroupDefiningStatementResult = {
				statementId: row.statementId,
				text: metric.body,
				originalLanguage: metric.originalLanguage,
				translations: [],
				agreementPercentage: row.agreementPercentage,
				...(row.skipPercentage === undefined ? {} : { skipPercentage: row.skipPercentage }),
				agreementCoefficient: row.clusterDefiningPosCoefficient,
				disagreementCoefficient: row.clusterDefiningNegCoefficient,
				...(row.clusterDefiningSkipCoefficient === undefined
					? {}
					: { skipCoefficient: row.clusterDefiningSkipCoefficient }),
				groups: groupStatsForStatement(clusters, aggregatesByStatement, row.statementId)
			};
			return [statement];
		})
	}));

	return {
		resultId: input.resultId,
		voteVersion: input.voteVersion,
		generatedAt: input.generatedAt,
		clusters: clusters.map((cluster) => ({ id: cluster.id, label: cluster.label })),
		consensusStatements,
		groups
	};
}

export function clusterStatementResultsAreEmpty(
	results: ConversationClusterStatementResults | null
) {
	if (!results) return true;
	return (
		results.consensusStatements.length === 0 &&
		results.groups.every((group) => group.statements.length === 0)
	);
}

export function formatAgreementPercent(fraction: number) {
	return Math.round(fraction * 100);
}

export function clusterStatementTextForLanguage(
	statement: Pick<
		ConsensusStatementResult | GroupDefiningStatementResult,
		'text' | 'originalLanguage' | 'translations'
	>,
	language: string
) {
	const originalLanguage = statement.originalLanguage ?? language;
	const translations = statement.translations ?? [];
	const displayedLanguage = selectPreferredLanguage(
		[language],
		[originalLanguage, ...translations.map((translation) => translation.language)],
		originalLanguage
	);
	return (
		translations.find((translation) => translation.language === displayedLanguage)?.text ??
		statement.text
	);
}
