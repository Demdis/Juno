import type {
	ConversationClusterMap,
	ConversationClusterStatementResults
} from '$lib/conversation-voting/contracts';
import type { PublicReportResult } from '$lib/public-report/contracts';
import { liveUpdateTopic } from '$lib/server/live-updates';
import { organizationDbFromEnv } from '$lib/server/db/env';
import { createAnalysisResultRepository } from '$lib/server/repositories/analysis-results';

export type StoredClusterMapPoint = ConversationClusterMap['points'][number] & {
	participantId: string;
};

export type StoredClusterMap = Omit<ConversationClusterMap, 'points' | 'me'> & {
	points: StoredClusterMapPoint[];
};

export function conversationLiveTopics(organizationId: string, conversationId: string) {
	return {
		activity: liveUpdateTopic('conversation', organizationId, conversationId, 'activity'),
		eligibility: liveUpdateTopic('conversation', organizationId, conversationId, 'eligibility'),
		publication: liveUpdateTopic('conversation', organizationId, conversationId, 'publication')
	};
}

export function personalizeClusterMap(
	map: StoredClusterMap,
	participantId: string
): ConversationClusterMap {
	const meRow = map.points.find((point) => point.participantId === participantId) ?? null;
	return {
		resultId: map.resultId,
		voteVersion: map.voteVersion,
		generatedAt: map.generatedAt,
		clusters: map.clusters,
		points: map.points
			.filter((point) => point.participantId !== participantId)
			.map(({ x, y, clusterId }) => ({ x, y, clusterId })),
		me: meRow ? { x: meRow.x, y: meRow.y, clusterId: meRow.clusterId } : null
	};
}

export async function loadStoredClusterMap(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string
): Promise<StoredClusterMap | null> {
	return createAnalysisResultRepository(organizationDbFromEnv(env)).getPublishedClusterMap(
		organizationId,
		conversationId
	);
}

export async function loadPublishedClusterStatementResults(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string
): Promise<ConversationClusterStatementResults | null> {
	return createAnalysisResultRepository(
		organizationDbFromEnv(env)
	).getPublishedClusterStatementResults(organizationId, conversationId);
}

export async function loadPublishedPublicReport(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string,
	participantId: string
): Promise<PublicReportResult | null> {
	return createAnalysisResultRepository(organizationDbFromEnv(env)).getPublishedPublicReport(
		organizationId,
		conversationId,
		participantId
	);
}

export async function loadPublishedUnpersonalizedPublicReport(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string
): Promise<PublicReportResult | null> {
	return createAnalysisResultRepository(
		organizationDbFromEnv(env)
	).getPublishedUnpersonalizedPublicReport(organizationId, conversationId);
}

export async function loadUnpersonalizedPublicReportForResult(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string,
	resultId: string
): Promise<PublicReportResult | null> {
	return createAnalysisResultRepository(
		organizationDbFromEnv(env)
	).getUnpersonalizedPublicReportForResult(organizationId, conversationId, resultId);
}

export async function loadPersonalizedClusterMap(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string,
	participantId: string
): Promise<ConversationClusterMap | null> {
	const stored = await loadStoredClusterMap(env, organizationId, conversationId);
	return stored ? personalizeClusterMap(stored, participantId) : null;
}
