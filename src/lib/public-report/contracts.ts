import type {
	ConversationClusterMapPoint,
	ConversationClusterStatementResults
} from '$lib/conversation-voting/contracts';

export interface PublicReportCluster {
	id: string;
	label: string;
	participantCount: number;
	centerX: number;
	centerY: number;
}

export interface PublicReportVoteBreakdown {
	agree: number;
	disagree: number;
	skip: number;
}

export type PublicReportVoteDisplay = 'percentages' | 'counts';

export interface PublicReportStatementGroupResult extends PublicReportVoteBreakdown {
	clusterId: string;
	label: string;
}

export interface PublicReportStatementResult {
	statementId: string;
	text: string;
	originalLanguage: string;
	translations: Array<{ language: string; text: string }>;
	statementNumber: number;
	consensusRank: number;
	overall: PublicReportVoteBreakdown;
	groups: PublicReportStatementGroupResult[];
}

export interface PublicReportResult {
	resultId: string;
	voteVersion: number;
	generatedAt: string;
	summary: {
		participantCount: number;
		participantsClustered: number;
		voteCount: number;
		statementCount: number;
		clusterCount: number;
		startedAt: string;
		closedAt: string | null;
		lastVoteAt: string | null;
	};
	clusters: PublicReportCluster[];
	map: {
		points: ConversationClusterMapPoint[];
		me: ConversationClusterMapPoint | null;
	};
	statementResults: ConversationClusterStatementResults;
	statements: PublicReportStatementResult[];
}
