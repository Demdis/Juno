import type { OrganizationDb } from '$lib/server/db/organization/client';
import type { StoredClusterMap } from '$lib/server/conversation-live';
import { assembleClusterStatementResults } from '$lib/conversation-voting/cluster-statement-results';
import type { ConversationClusterStatementResults } from '$lib/conversation-voting/contracts';
import type { PublicReportResult } from '$lib/public-report/contracts';
import { createPublicReportMap, createUnpersonalizedPublicReportMap } from '$lib/public-report/map';
import {
	analysisResults,
	clusterResultClusters,
	clusterResultClusterStatements,
	clusterResultParticipants,
	clusterResultStatements,
	conversationAnalysisPublications,
	conversations,
	organizationEvents,
	statements,
	statementTranslations,
	votes
} from '$lib/server/db/organization/schema';
import { pickWeightedRandom } from '$lib/server/analysis/weighted-pick';
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';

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
	source: 'polarization-weighted';
}

const boundedLimit = (limit: number) => Math.max(1, Math.min(Math.trunc(limit), 100));

function normalizeClusterStatementAggregate<
	T extends {
		agreementCount: number;
		disagreementCount: number;
		skipCount: number;
		unseenCount: number;
		agreementPercentage: number;
		clusterDefiningPosCoefficient: number;
		clusterDefiningNegCoefficient: number;
		clusterDefiningSkipCoefficient: number;
	}
>(row: T) {
	const participantCount =
		row.agreementCount + row.disagreementCount + row.skipCount + row.unseenCount;
	return {
		...row,
		agreementPercentage: Number(row.agreementPercentage),
		skipPercentage: participantCount === 0 ? 0 : row.skipCount / participantCount,
		clusterDefiningPosCoefficient: Number(row.clusterDefiningPosCoefficient),
		clusterDefiningNegCoefficient: Number(row.clusterDefiningNegCoefficient),
		clusterDefiningSkipCoefficient: Number(row.clusterDefiningSkipCoefficient)
	};
}

/**
 * Query-only access to the currently published clustering projections.
 *
 * Every query begins at conversation_analysis_publication, so staged and superseded result rows are
 * never visible. Next-statement choice is a seeded weighted draw on persisted polarization.
 * `drawKey` must change after each accepted vote so the next card is a new draw.
 */
export const createAnalysisResultRepository = (database: OrganizationDb) => ({
	async findNextStatement(
		organizationId: string,
		conversationId: string,
		participantId: string | string[],
		drawKey: string | number = 0,
		includePending = false
	): Promise<AnalysisStatementCandidate | null> {
		void drawKey;
		const participantIds = Array.isArray(participantId) ? participantId : [participantId];
		const weights = await database
			.select({
				resultId: conversationAnalysisPublications.activeResultId,
				id: statements.id,
				score: clusterResultStatements.polarizationMeasurement
			})
			.from(statements)
			.leftJoin(
				votes,
				and(
					eq(votes.organizationId, statements.organizationId),
					eq(votes.conversationId, statements.conversationId),
					inArray(votes.participantId, participantIds),
					eq(votes.statementId, statements.id)
				)
			)
			.leftJoin(
				conversationAnalysisPublications,
				and(
					eq(conversationAnalysisPublications.organizationId, statements.organizationId),
					eq(conversationAnalysisPublications.conversationId, statements.conversationId)
				)
			)
			.leftJoin(
				clusterResultStatements,
				and(
					eq(clusterResultStatements.organizationId, statements.organizationId),
					eq(clusterResultStatements.conversationId, statements.conversationId),
					eq(clusterResultStatements.statementId, statements.id),
					eq(clusterResultStatements.resultId, conversationAnalysisPublications.activeResultId)
				)
			)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId),
					includePending
						? inArray(statements.status, ['draft', 'published'])
						: eq(statements.status, 'published'),
					isNull(statements.position),
					isNull(votes.id)
				)
			);

		if (weights.length === 0) return null;
		const resultId = weights[0]?.resultId ?? 'none';
		const pickedId = pickWeightedRandom(
			crypto.randomUUID(),
			weights.map((row) => ({ id: row.id, weight: Number(row.score) }))
		);
		if (!pickedId) return null;

		const [statement] = await database
			.select({
				id: statements.id,
				body: statements.body,
				originalLanguage: statements.originalLanguage,
				authorName: statements.authorName,
				authorAvatarUrl: statements.authorAvatarUrl,
				position: statements.position
			})
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId),
					eq(statements.id, pickedId)
				)
			)
			.limit(1);
		if (!statement) return null;

		const score = Number(weights.find((row) => row.id === pickedId)?.score ?? 0);
		return { ...statement, resultId, rank: 0, score, source: 'polarization-weighted' };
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

	async getPublishedClusterMap(
		organizationId: string,
		conversationId: string
	): Promise<StoredClusterMap | null> {
		const [published] = await database
			.select({
				resultId: conversationAnalysisPublications.activeResultId,
				voteVersion: analysisResults.sourceVoteVersion,
				generatedAt: analysisResults.generatedAt
			})
			.from(conversationAnalysisPublications)
			.innerJoin(
				analysisResults,
				and(
					eq(analysisResults.organizationId, conversationAnalysisPublications.organizationId),
					eq(analysisResults.conversationId, conversationAnalysisPublications.conversationId),
					eq(analysisResults.id, conversationAnalysisPublications.activeResultId)
				)
			)
			.where(
				and(
					eq(conversationAnalysisPublications.organizationId, organizationId),
					eq(conversationAnalysisPublications.conversationId, conversationId)
				)
			)
			.limit(1);
		if (!published) return null;

		const [clusters, points] = await Promise.all([
			database
				.select({
					id: clusterResultClusters.clusterId,
					label: clusterResultClusters.label,
					centerX: clusterResultClusters.centerX,
					centerY: clusterResultClusters.centerY
				})
				.from(clusterResultClusters)
				.where(
					and(
						eq(clusterResultClusters.organizationId, organizationId),
						eq(clusterResultClusters.conversationId, conversationId),
						eq(clusterResultClusters.resultId, published.resultId)
					)
				),
			database
				.select({
					participantId: clusterResultParticipants.participantId,
					clusterId: clusterResultParticipants.clusterId,
					x: clusterResultParticipants.x,
					y: clusterResultParticipants.y
				})
				.from(clusterResultParticipants)
				.where(
					and(
						eq(clusterResultParticipants.organizationId, organizationId),
						eq(clusterResultParticipants.conversationId, conversationId),
						eq(clusterResultParticipants.resultId, published.resultId)
					)
				)
		]);

		if (clusters.length === 0 || points.length === 0) return null;

		return {
			resultId: published.resultId,
			voteVersion: published.voteVersion,
			generatedAt: published.generatedAt.toISOString(),
			clusters: clusters.map((cluster) => ({
				...cluster,
				centerX: Number(cluster.centerX),
				centerY: Number(cluster.centerY)
			})),
			points: points.map((point) => ({
				...point,
				x: Number(point.x),
				y: Number(point.y)
			}))
		};
	},

	async getPublishedClusterStatementResults(
		organizationId: string,
		conversationId: string
	): Promise<ConversationClusterStatementResults | null> {
		const [published] = await database
			.select({
				resultId: conversationAnalysisPublications.activeResultId,
				voteVersion: analysisResults.sourceVoteVersion,
				generatedAt: analysisResults.generatedAt
			})
			.from(conversationAnalysisPublications)
			.innerJoin(
				analysisResults,
				and(
					eq(analysisResults.organizationId, conversationAnalysisPublications.organizationId),
					eq(analysisResults.conversationId, conversationAnalysisPublications.conversationId),
					eq(analysisResults.id, conversationAnalysisPublications.activeResultId)
				)
			)
			.where(
				and(
					eq(conversationAnalysisPublications.organizationId, organizationId),
					eq(conversationAnalysisPublications.conversationId, conversationId)
				)
			)
			.limit(1);
		if (!published) return null;

		const [clusters, metrics, aggregates] = await Promise.all([
			database
				.select({
					id: clusterResultClusters.clusterId,
					label: clusterResultClusters.label
				})
				.from(clusterResultClusters)
				.where(
					and(
						eq(clusterResultClusters.organizationId, organizationId),
						eq(clusterResultClusters.conversationId, conversationId),
						eq(clusterResultClusters.resultId, published.resultId)
					)
				),
			database
				.select({
					statementId: statements.id,
					body: statements.body,
					originalLanguage: statements.originalLanguage,
					meanAgreementPercentage: clusterResultStatements.meanAgreementPercentage,
					consensusPoints: clusterResultStatements.consensusPoints,
					consensusRank: clusterResultStatements.consensusRank,
					polarizationMeasurement: clusterResultStatements.polarizationMeasurement
				})
				.from(clusterResultStatements)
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
						eq(clusterResultStatements.organizationId, organizationId),
						eq(clusterResultStatements.conversationId, conversationId),
						eq(clusterResultStatements.resultId, published.resultId),
						eq(statements.status, 'published')
					)
				),
			database
				.select({
					clusterId: clusterResultClusterStatements.clusterId,
					statementId: clusterResultClusterStatements.statementId,
					agreementCount: clusterResultClusterStatements.agreementCount,
					disagreementCount: clusterResultClusterStatements.disagreementCount,
					skipCount: clusterResultClusterStatements.skipCount,
					unseenCount: clusterResultClusterStatements.unseenCount,
					agreementPercentage: clusterResultClusterStatements.agreementPercentage,
					clusterDefiningPosCoefficient:
						clusterResultClusterStatements.clusterDefiningPosCoefficient,
					clusterDefiningNegCoefficient:
						clusterResultClusterStatements.clusterDefiningNegCoefficient,
					clusterDefiningSkipCoefficient:
						clusterResultClusterStatements.clusterDefiningSkipCoefficient
				})
				.from(clusterResultClusterStatements)
				.where(
					and(
						eq(clusterResultClusterStatements.organizationId, organizationId),
						eq(clusterResultClusterStatements.conversationId, conversationId),
						eq(clusterResultClusterStatements.resultId, published.resultId)
					)
				)
		]);

		const results = assembleClusterStatementResults({
			resultId: published.resultId,
			voteVersion: published.voteVersion,
			generatedAt: published.generatedAt.toISOString(),
			clusters,
			metrics: metrics.map((metric) => ({
				...metric,
				meanAgreementPercentage: Number(metric.meanAgreementPercentage),
				consensusPoints: Number(metric.consensusPoints),
				consensusRank: Number(metric.consensusRank),
				polarizationMeasurement: Number(metric.polarizationMeasurement)
			})),
			aggregates: aggregates.map(normalizeClusterStatementAggregate)
		});
		if (!results) return null;

		const selectedStatementIds = [
			...results.consensusStatements.map((statement) => statement.statementId),
			...results.groups.flatMap((group) =>
				group.statements.map((statement) => statement.statementId)
			)
		];
		if (selectedStatementIds.length === 0) return results;

		const translations = await database
			.select({
				statementId: statementTranslations.statementId,
				language: statementTranslations.language,
				text: statementTranslations.body
			})
			.from(statementTranslations)
			.where(
				and(
					eq(statementTranslations.organizationId, organizationId),
					eq(statementTranslations.conversationId, conversationId),
					inArray(statementTranslations.statementId, [...new Set(selectedStatementIds)])
				)
			)
			.orderBy(asc(statementTranslations.language));
		const translationsByStatement = new Map<string, Array<{ language: string; text: string }>>();
		for (const translation of translations) {
			const current = translationsByStatement.get(translation.statementId) ?? [];
			current.push({ language: translation.language, text: translation.text });
			translationsByStatement.set(translation.statementId, current);
		}

		return {
			...results,
			consensusStatements: results.consensusStatements.map((statement) => ({
				...statement,
				translations: translationsByStatement.get(statement.statementId) ?? []
			})),
			groups: results.groups.map((group) => ({
				...group,
				statements: group.statements.map((statement) => ({
					...statement,
					translations: translationsByStatement.get(statement.statementId) ?? []
				}))
			}))
		};
	},

	async getPublishedPublicReport(
		organizationId: string,
		conversationId: string,
		participantId: string | null,
		resolvedResultId?: string
	): Promise<PublicReportResult | null> {
		const selection = {
			resultId: analysisResults.id,
			voteVersion: analysisResults.sourceVoteVersion,
			generatedAt: analysisResults.generatedAt,
			participantCount: analysisResults.participantCount,
			participantsClustered: analysisResults.participantsClustered,
			voteCount: analysisResults.voteCount,
			statementCount: analysisResults.statementCount,
			clusterCount: analysisResults.clusterCount,
			lastVoteAt: analysisResults.lastVoteAt,
			startedAt: conversations.createdAt,
			conversationStatus: conversations.status
		};
		const [published] = resolvedResultId
			? await database
					.select(selection)
					.from(analysisResults)
					.innerJoin(
						conversations,
						and(
							eq(conversations.organizationId, analysisResults.organizationId),
							eq(conversations.id, analysisResults.conversationId)
						)
					)
					.where(
						and(
							eq(analysisResults.organizationId, organizationId),
							eq(analysisResults.conversationId, conversationId),
							eq(analysisResults.id, resolvedResultId),
							eq(analysisResults.status, 'ready')
						)
					)
					.limit(1)
			: await database
					.select(selection)
					.from(conversationAnalysisPublications)
					.innerJoin(
						analysisResults,
						and(
							eq(analysisResults.organizationId, conversationAnalysisPublications.organizationId),
							eq(analysisResults.conversationId, conversationAnalysisPublications.conversationId),
							eq(analysisResults.id, conversationAnalysisPublications.activeResultId)
						)
					)
					.innerJoin(
						conversations,
						and(
							eq(conversations.organizationId, conversationAnalysisPublications.organizationId),
							eq(conversations.id, conversationAnalysisPublications.conversationId)
						)
					)
					.where(
						and(
							eq(conversationAnalysisPublications.organizationId, organizationId),
							eq(conversationAnalysisPublications.conversationId, conversationId)
						)
					)
					.limit(1);
		if (!published) return null;

		const closedEvent =
			published.conversationStatus === 'closed'
				? await database
						.select({ occurredAt: organizationEvents.occurredAt })
						.from(organizationEvents)
						.where(
							and(
								eq(organizationEvents.organizationId, organizationId),
								eq(organizationEvents.conversationId, conversationId),
								eq(organizationEvents.eventType, 'conversation.closed')
							)
						)
						.orderBy(desc(organizationEvents.occurredAt))
						.limit(1)
				: [];
		const closedAt = closedEvent[0]?.occurredAt ?? null;

		const [clusterRows, metricRows, aggregateRows, participantRows] = await Promise.all([
			database
				.select({
					id: clusterResultClusters.clusterId,
					label: clusterResultClusters.label,
					participantCount: clusterResultClusters.participantCount,
					centerX: clusterResultClusters.centerX,
					centerY: clusterResultClusters.centerY
				})
				.from(clusterResultClusters)
				.where(
					and(
						eq(clusterResultClusters.organizationId, organizationId),
						eq(clusterResultClusters.conversationId, conversationId),
						eq(clusterResultClusters.resultId, published.resultId)
					)
				)
				.orderBy(asc(clusterResultClusters.clusterId)),
			database
				.select({
					statementId: statements.id,
					body: statements.body,
					originalLanguage: statements.originalLanguage,
					createdAt: statements.createdAt,
					meanAgreementPercentage: clusterResultStatements.meanAgreementPercentage,
					consensusPoints: clusterResultStatements.consensusPoints,
					consensusRank: clusterResultStatements.consensusRank,
					polarizationMeasurement: clusterResultStatements.polarizationMeasurement
				})
				.from(clusterResultStatements)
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
						eq(clusterResultStatements.organizationId, organizationId),
						eq(clusterResultStatements.conversationId, conversationId),
						eq(clusterResultStatements.resultId, published.resultId),
						eq(statements.status, 'published')
					)
				)
				.orderBy(asc(clusterResultStatements.consensusRank)),
			database
				.select({
					clusterId: clusterResultClusterStatements.clusterId,
					statementId: clusterResultClusterStatements.statementId,
					agreementCount: clusterResultClusterStatements.agreementCount,
					disagreementCount: clusterResultClusterStatements.disagreementCount,
					skipCount: clusterResultClusterStatements.skipCount,
					unseenCount: clusterResultClusterStatements.unseenCount,
					agreementPercentage: clusterResultClusterStatements.agreementPercentage,
					clusterDefiningPosCoefficient:
						clusterResultClusterStatements.clusterDefiningPosCoefficient,
					clusterDefiningNegCoefficient:
						clusterResultClusterStatements.clusterDefiningNegCoefficient,
					clusterDefiningSkipCoefficient:
						clusterResultClusterStatements.clusterDefiningSkipCoefficient
				})
				.from(clusterResultClusterStatements)
				.where(
					and(
						eq(clusterResultClusterStatements.organizationId, organizationId),
						eq(clusterResultClusterStatements.conversationId, conversationId),
						eq(clusterResultClusterStatements.resultId, published.resultId)
					)
				),
			database
				.select({
					participantId: clusterResultParticipants.participantId,
					clusterId: clusterResultParticipants.clusterId,
					x: clusterResultParticipants.x,
					y: clusterResultParticipants.y
				})
				.from(clusterResultParticipants)
				.where(
					and(
						eq(clusterResultParticipants.organizationId, organizationId),
						eq(clusterResultParticipants.conversationId, conversationId),
						eq(clusterResultParticipants.resultId, published.resultId)
					)
				)
		]);
		if (clusterRows.length === 0 || metricRows.length === 0) return null;

		const statementIds = metricRows.map((row) => row.statementId);
		const translationRows = await database
			.select({
				statementId: statementTranslations.statementId,
				language: statementTranslations.language,
				text: statementTranslations.body
			})
			.from(statementTranslations)
			.where(
				and(
					eq(statementTranslations.organizationId, organizationId),
					eq(statementTranslations.conversationId, conversationId),
					inArray(statementTranslations.statementId, statementIds)
				)
			)
			.orderBy(asc(statementTranslations.language));
		const translationsByStatement = new Map<string, Array<{ language: string; text: string }>>();
		for (const translation of translationRows) {
			const translations = translationsByStatement.get(translation.statementId) ?? [];
			translations.push({ language: translation.language, text: translation.text });
			translationsByStatement.set(translation.statementId, translations);
		}

		const clusters = clusterRows.map((cluster) => ({
			...cluster,
			centerX: Number(cluster.centerX),
			centerY: Number(cluster.centerY)
		}));
		const metrics = metricRows.map((metric) => ({
			...metric,
			meanAgreementPercentage: Number(metric.meanAgreementPercentage),
			consensusPoints: Number(metric.consensusPoints),
			consensusRank: Number(metric.consensusRank),
			polarizationMeasurement: Number(metric.polarizationMeasurement)
		}));
		const aggregates = aggregateRows.map(normalizeClusterStatementAggregate);
		const assembled = assembleClusterStatementResults({
			resultId: published.resultId,
			voteVersion: published.voteVersion,
			generatedAt: published.generatedAt.toISOString(),
			clusters,
			metrics,
			aggregates
		});
		if (!assembled) return null;
		const statementResults = {
			...assembled,
			consensusStatements: assembled.consensusStatements.map((statement) => ({
				...statement,
				translations: translationsByStatement.get(statement.statementId) ?? []
			})),
			groups: assembled.groups.map((group) => ({
				...group,
				statements: group.statements.map((statement) => ({
					...statement,
					translations: translationsByStatement.get(statement.statementId) ?? []
				}))
			}))
		};
		const clusterLabelById = new Map(clusters.map((cluster) => [cluster.id, cluster.label]));
		const aggregatesByStatement = Map.groupBy(aggregates, (row) => row.statementId);
		const statementNumberById = new Map(
			[...metrics]
				.sort(
					(left, right) =>
						left.createdAt.getTime() - right.createdAt.getTime() ||
						left.statementId.localeCompare(right.statementId)
				)
				.map((statement, index) => [statement.statementId, index + 1])
		);

		return {
			resultId: published.resultId,
			voteVersion: published.voteVersion,
			generatedAt: published.generatedAt.toISOString(),
			summary: {
				participantCount: published.participantCount,
				participantsClustered: published.participantsClustered,
				voteCount: published.voteCount,
				statementCount: published.statementCount,
				clusterCount: published.clusterCount,
				startedAt: published.startedAt.toISOString(),
				closedAt: closedAt?.toISOString() ?? null,
				lastVoteAt: published.lastVoteAt?.toISOString() ?? null
			},
			clusters,
			map: participantId
				? createPublicReportMap(participantRows, participantId)
				: createUnpersonalizedPublicReportMap(participantRows),
			statementResults,
			statements: metrics.map((metric) => {
				const rows = aggregatesByStatement.get(metric.statementId) ?? [];
				const groups = rows.map((row) => ({
					clusterId: row.clusterId,
					label: clusterLabelById.get(row.clusterId) ?? row.clusterId,
					agree: row.agreementCount,
					disagree: row.disagreementCount,
					skip: row.skipCount
				}));
				return {
					statementId: metric.statementId,
					text: metric.body,
					originalLanguage: metric.originalLanguage,
					translations: translationsByStatement.get(metric.statementId) ?? [],
					statementNumber: statementNumberById.get(metric.statementId)!,
					consensusRank: metric.consensusRank,
					overall: groups.reduce(
						(total, group) => ({
							agree: total.agree + group.agree,
							disagree: total.disagree + group.disagree,
							skip: total.skip + group.skip
						}),
						{ agree: 0, disagree: 0, skip: 0 }
					),
					groups
				};
			})
		};
	},

	async getPublishedUnpersonalizedPublicReport(
		organizationId: string,
		conversationId: string
	): Promise<PublicReportResult | null> {
		return this.getPublishedPublicReport(organizationId, conversationId, null);
	},

	async getUnpersonalizedPublicReportForResult(
		organizationId: string,
		conversationId: string,
		resultId: string
	): Promise<PublicReportResult | null> {
		return this.getPublishedPublicReport(organizationId, conversationId, null, resultId);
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
