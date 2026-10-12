export interface StatementExportVotes {
	agree: number;
	disagree: number;
	skip: number;
}

export interface StatementExportGroup {
	id: string;
	label: string;
	votes: StatementExportVotes;
}

export interface StatementExportConsensus {
	label: string;
	votes: StatementExportVotes;
}

export interface StatementExportLegend {
	agree: string;
	disagree: string;
	skip: string;
}

export const defaultStatementExportLegend = {
	agree: 'Agreed',
	disagree: 'Disagreed',
	skip: 'Skipped'
} as const satisfies StatementExportLegend;

export type StatementExportSegmentKey = keyof StatementExportVotes;

export interface StatementExportSegment {
	key: StatementExportSegmentKey;
	percent: number;
	count: number;
}

export function statementExportSegments(votes: StatementExportVotes): StatementExportSegment[] {
	const total = votes.agree + votes.disagree + votes.skip;
	if (total <= 0) return [];

	return (['agree', 'disagree', 'skip'] as const)
		.map((key) => ({
			key,
			percent: Math.round((votes[key] / total) * 100),
			count: votes[key]
		}))
		.filter((segment) => segment.percent > 0);
}

export function statementExportGridTemplate(segments: readonly StatementExportSegment[]): string {
	return segments.map((segment) => `${segment.percent}fr`).join(' ');
}

export function statementExportRowSummary(
	label: string,
	segments: readonly StatementExportSegment[],
	legend: StatementExportLegend
): string {
	if (segments.length === 0) return `${label}: no votes`;
	const parts = segments.map(
		(segment) => `${segment.percent}% ${legend[segment.key].toLowerCase()}`
	);
	return `${label}: ${parts.join(', ')}`;
}
