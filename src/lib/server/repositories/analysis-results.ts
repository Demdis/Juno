import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	clusterResultClusters,
	clusterResultClusterStatements,
	clusterResultParticipants,
	clusterResultStatements,
	conversationAnalysisPublications,
	statements,
	votes
} from '$lib/server/db/organization/schema';
import { and, asc, eq, isNull } from 'drizzle-orm';

export interface AnalysisStatementCandidate {
	id: string;
	body: string;
	originalLanguage: string;
	authorName: string | null;
	authorAvatarUrl: string | null;
	position: number | null;
	resultId: string;
	rank: number;
	score: number;
	source: 'participant-cluster';
}

const boundedLimit = (limit: number) => Math.max(1, Math.min(Math.trunc(limit), 100));

/**
 * Query-only access to the currently published clustering projections.
 *
 * Every query begins at conversation_analysis_publication, so staged and superseded result rows are
 * never visible. Ranked statement queries use persisted integer ranks rather than sorting computed
 * floating-point coefficients at request time.
 */
export const createAnalysisResultRepository = (database: OrganizationDb) => ({
	async findNextStatement(
		organizationId: string,
		conversationId: string,
		participantId: string
	): Promise<AnalysisStatementCandidate | null> {
		const [active] = await database
			.select({
				resultId: conversationAnalysisPublications.activeResultId,
				clusterId: clusterResultParticipants.clusterId
			})
			.from(conversationAnalysisPublications)
			.leftJoin(
				clusterResultParticipants,
				and(
					eq(
						clusterResultParticipants.organizationId,
						conversationAnalysisPublications.organizationId
					),
					eq(
						clusterResultParticipants.conversationId,
						conversationAnalysisPublications.conversationId
					),
					eq(clusterResultParticipants.resultId, conversationAnalysisPublications.activeResultId),
					eq(clusterResultParticipants.participantId, participantId)
				)
			)
			.where(
				and(
					eq(conversationAnalysisPublications.organizationId, organizationId),
					eq(conversationAnalysisPublications.conversationId, conversationId)
				)
			)
			.limit(1);

		if (!active?.clusterId) return null;

		const [candidate] = await database
			.select({
				id: statements.id,
				body: statements.body,
				originalLanguage: statements.originalLanguage,
				authorName: statements.authorName,
				authorAvatarUrl: statements.authorAvatarUrl,
				position: statements.position,
				resultId: clusterResultClusterStatements.resultId,
				rank: clusterResultClusterStatements.selectionRank,
				score: clusterResultClusterStatements.selectionScore
			})
			.from(clusterResultClusterStatements)
			.innerJoin(
				statements,
				and(
					eq(statements.organizationId, clusterResultClusterStatements.organizationId),
					eq(statements.conversationId, clusterResultClusterStatements.conversationId),
					eq(statements.id, clusterResultClusterStatements.statementId)
				)
			)
			.leftJoin(
				votes,
				and(
					eq(votes.organizationId, clusterResultClusterStatements.organizationId),
					eq(votes.conversationId, clusterResultClusterStatements.conversationId),
					eq(votes.participantId, participantId),
					eq(votes.statementId, clusterResultClusterStatements.statementId)
				)
			)
			.where(
				and(
					eq(clusterResultClusterStatements.organizationId, organizationId),
					eq(clusterResultClusterStatements.conversationId, conversationId),
					eq(clusterResultClusterStatements.resultId, active.resultId),
					eq(clusterResultClusterStatements.clusterId, active.clusterId),
					eq(statements.status, 'published'),
					isNull(statements.position),
					isNull(votes.id)
				)
			)
			.orderBy(
				asc(clusterResultClusterStatements.selectionRank),
				asc(clusterResultClusterStatements.statementId)
			)
			.limit(1);

		return candidate ? { ...candidate, source: 'participant-cluster' } : null;
	},

	async listConsensusStatements(organizationId: string, conversationId: string, limit = 20) {
		return database
			.select({
				resultId: clusterResultStatements.resultId,
				statementId: statements.id,
				body: statements.body,
				meanAgreementPercentage: clusterResultStatements.meanAgreementPercentage,
				consensusPoints: clusterResultStatements.consensusPoints,
				consensusRank: clusterResultStatements.consensusRank,
				polarizationMeasurement: clusterResultStatements.polarizationMeasurement
			})
			.from(conversationAnalysisPublications)
			.innerJoin(
				clusterResultStatements,
				and(
					eq(
						clusterResultStatements.organizationId,
						conversationAnalysisPublications.organizationId
					),
					eq(
						clusterResultStatements.conversationId,
						conversationAnalysisPublications.conversationId
					),
					eq(clusterResultStatements.resultId, conversationAnalysisPublications.activeResultId)
				)
			)
			.innerJoin(
				statements,
				and(
					eq(statements.organizationId, clusterResultStatements.organizationId),
					eq(statements.conversationId, clusterResultStatements.conversationId),
					eq(statements.id, clusterResultStatements.statementId)
				)
			)
			.where(
				and(
					eq(conversationAnalysisPublications.organizationId, organizationId),
					eq(conversationAnalysisPublications.conversationId, conversationId),
					eq(statements.status, 'published')
				)
			)
			.orderBy(asc(clusterResultStatements.consensusRank))
			.limit(boundedLimit(limit));
	},

	async getParticipantProjection(
		organizationId: string,
		conversationId: string,
		participantId: string
	) {
		const [participant] = await database
			.select({
				resultId: conversationAnalysisPublications.activeResultId,
				participantId: clusterResultParticipants.participantId,
				clusterId: clusterResultParticipants.clusterId,
				x: clusterResultParticipants.x,
				y: clusterResultParticipants.y,
				clusterLabel: clusterResultClusters.label,
				clusterSummary: clusterResultClusters.summary,
				clusterParticipantCount: clusterResultClusters.participantCount,
				centerX: clusterResultClusters.centerX,
				centerY: clusterResultClusters.centerY
			})
			.from(conversationAnalysisPublications)
			.innerJoin(
				clusterResultParticipants,
				and(
					eq(
						clusterResultParticipants.organizationId,
						conversationAnalysisPublications.organizationId
					),
					eq(
						clusterResultParticipants.conversationId,
						conversationAnalysisPublications.conversationId
					),
					eq(clusterResultParticipants.resultId, conversationAnalysisPublications.activeResultId),
					eq(clusterResultParticipants.participantId, participantId)
				)
			)
			.innerJoin(
				clusterResultClusters,
				and(
					eq(clusterResultClusters.organizationId, clusterResultParticipants.organizationId),
					eq(clusterResultClusters.conversationId, clusterResultParticipants.conversationId),
					eq(clusterResultClusters.resultId, clusterResultParticipants.resultId),
					eq(clusterResultClusters.clusterId, clusterResultParticipants.clusterId)
				)
			)
			.where(
				and(
					eq(conversationAnalysisPublications.organizationId, organizationId),
					eq(conversationAnalysisPublications.conversationId, conversationId)
				)
			)
			.limit(1);

		return participant ?? null;
	}
});

export type AnalysisResultRepository = ReturnType<typeof createAnalysisResultRepository>;
