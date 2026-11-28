import {
	ConversationAnalysisConfigurationError,
	normalizeAndValidateConversationAnalysisConfiguration
} from '$lib/server/conversation-analysis-configuration';
import type { ConversationReportConfigurationV1 } from '$lib/server/conversation-report-configuration';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationExploratoryAnalysisRunResults,
	conversationExploratoryAnalysisRuns,
	conversations,
	organizationEvents
} from '$lib/server/db/organization/schema';
import { createAnalysisCardOutputRepository } from './analysis-card-output';
import { createOrganizationEventRecord } from '$lib/server/organization-events';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, desc, eq } from 'drizzle-orm';

export type ExploratoryAnalysisRunStatus =
	'pending' | 'dispatched' | 'processing' | 'succeeded' | 'insufficient-data' | 'failed';

export type ExploratoryAnalysisRun = {
	id: string;
	organizationId: string;
	conversationId: string;
	configuration: ConversationReportConfigurationV1;
	configurationSchemaVersion: number;
	configurationSha256: string;
	targetInputVersion: number;
	targetVoteVersion: number;
	status: ExploratoryAnalysisRunStatus;
	errorCode: string | null;
	requestedAt: Date;
	startedAt: Date | null;
	completedAt: Date | null;
	expiresAt: Date;
	resultId: string | null;
};

export type ExploratoryAnalysisErrorCode =
	| 'active-run'
	| 'configuration-empty'
	| 'configuration-invalid'
	| 'source-not-found'
	| 'statement-not-found'
	| 'card-answer-filter-invalid'
	| 'not-found';

export class ExploratoryAnalysisError extends Error {
	constructor(
		readonly status: 400 | 404 | 409,
		readonly code: ExploratoryAnalysisErrorCode
	) {
		super(code);
	}
}

const runWhere = (organizationId: string, conversationId: string, runId: string) =>
	and(
		eq(conversationExploratoryAnalysisRuns.organizationId, organizationId),
		eq(conversationExploratoryAnalysisRuns.conversationId, conversationId),
		eq(conversationExploratoryAnalysisRuns.id, runId)
	);

const isUniqueViolation = (cause: unknown): boolean => {
	if (!cause || typeof cause !== 'object') return false;
	if ('code' in cause && cause.code === '23505') return true;
	return 'cause' in cause && isUniqueViolation(cause.cause);
};

const rowToRun = (row: {
	id: string;
	organizationId: string;
	conversationId: string;
	configuration: Record<string, unknown>;
	configurationSchemaVersion: number;
	configurationSha256: string;
	targetInputVersion: number;
	targetVoteVersion: number;
	status: ExploratoryAnalysisRunStatus;
	errorCode: string | null;
	requestedAt: Date;
	startedAt: Date | null;
	completedAt: Date | null;
	expiresAt: Date;
	resultId: string | null;
}): ExploratoryAnalysisRun => ({
	...row,
	configuration: row.configuration as ConversationReportConfigurationV1
});

const selectRun = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	runId: string
) => {
	const [row] = await database
		.select({
			id: conversationExploratoryAnalysisRuns.id,
			organizationId: conversationExploratoryAnalysisRuns.organizationId,
			conversationId: conversationExploratoryAnalysisRuns.conversationId,
			configuration: conversationExploratoryAnalysisRuns.configuration,
			configurationSchemaVersion: conversationExploratoryAnalysisRuns.configurationSchemaVersion,
			configurationSha256: conversationExploratoryAnalysisRuns.configurationSha256,
			targetInputVersion: conversationExploratoryAnalysisRuns.targetInputVersion,
			targetVoteVersion: conversationExploratoryAnalysisRuns.targetVoteVersion,
			status: conversationExploratoryAnalysisRuns.status,
			errorCode: conversationExploratoryAnalysisRuns.errorCode,
			requestedAt: conversationExploratoryAnalysisRuns.requestedAt,
			startedAt: conversationExploratoryAnalysisRuns.startedAt,
			completedAt: conversationExploratoryAnalysisRuns.completedAt,
			expiresAt: conversationExploratoryAnalysisRuns.expiresAt,
			resultId: conversationExploratoryAnalysisRunResults.resultId
		})
		.from(conversationExploratoryAnalysisRuns)
		.leftJoin(
			conversationExploratoryAnalysisRunResults,
			and(
				eq(
					conversationExploratoryAnalysisRunResults.organizationId,
					conversationExploratoryAnalysisRuns.organizationId
				),
				eq(
					conversationExploratoryAnalysisRunResults.conversationId,
					conversationExploratoryAnalysisRuns.conversationId
				),
				eq(conversationExploratoryAnalysisRunResults.runId, conversationExploratoryAnalysisRuns.id)
			)
		)
		.where(runWhere(organizationId, conversationId, runId))
		.limit(1);
	return row ? rowToRun(row) : null;
};

export const createConversationExploratoryAnalysesRepository = (
	database: OrganizationDb,
	authorization: OrganizationAuthorization
) => ({
	async listRuns(organizationId: string, conversationId: string, limit = 10) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			report: ['read']
		});
		const rows = await database
			.select({ id: conversationExploratoryAnalysisRuns.id })
			.from(conversationExploratoryAnalysisRuns)
			.where(
				and(
					eq(conversationExploratoryAnalysisRuns.organizationId, organizationId),
					eq(conversationExploratoryAnalysisRuns.conversationId, conversationId)
				)
			)
			.orderBy(
				desc(conversationExploratoryAnalysisRuns.requestedAt),
				desc(conversationExploratoryAnalysisRuns.id)
			)
			.limit(Math.max(1, Math.min(limit, 100)));
		return Promise.all(
			rows.map(({ id }) => selectRun(database, organizationId, conversationId, id))
		);
	},

	async getRun(organizationId: string, conversationId: string, runId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			report: ['read']
		});
		return selectRun(database, organizationId, conversationId, runId);
	},

	/** Resolve the authorized immutable run first; never accept a browser-selected result/cohort. */
	async readCardOutputs(
		organizationId: string,
		conversationId: string,
		runId: string,
		selectedCardIds: readonly string[]
	) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			report: ['read']
		});
		const run = await selectRun(database, organizationId, conversationId, runId);
		if (!run) throw new ExploratoryAnalysisError(404, 'not-found');
		if (run.status !== 'succeeded' || !run.resultId) return null;
		return createAnalysisCardOutputRepository(database, {
			organizationId,
			conversationId,
			resultId: run.resultId
		}).read(selectedCardIds);
	},

	async requestRun(input: {
		organizationId: string;
		conversationId: string;
		configuration: unknown;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		let validated;
		try {
			validated = await normalizeAndValidateConversationAnalysisConfiguration(
				database,
				input.organizationId,
				input.conversationId,
				input.configuration
			);
		} catch (cause) {
			if (cause instanceof ConversationAnalysisConfigurationError) {
				throw new ExploratoryAnalysisError(400, cause.code);
			}
			throw cause;
		}
		// No filters means the whole eligible dataset at these frozen cutoffs.

		const [conversation] = await database
			.select({
				analysisInputVersion: conversations.analysisInputVersion,
				voteVersion: conversations.voteVersion
			})
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, input.organizationId),
					eq(conversations.id, input.conversationId)
				)
			)
			.limit(1);
		if (!conversation) throw new ExploratoryAnalysisError(404, 'not-found');

		const id = crypto.randomUUID();
		const now = new Date();
		const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
		try {
			await database.transaction(async (transaction) => {
				await transaction.insert(conversationExploratoryAnalysisRuns).values({
					id,
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					requestedByUserId: authorization.user.id,
					configuration: validated.configuration,
					configurationSchemaVersion: validated.configurationSchemaVersion,
					configurationSha256: validated.configurationSha256,
					targetInputVersion: conversation.analysisInputVersion,
					targetVoteVersion: conversation.voteVersion,
					publicationGeneration: 1,
					status: 'pending',
					requestedAt: now,
					updatedAt: now,
					expiresAt
				});
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId: input.organizationId,
						conversationId: input.conversationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'conversation.analysis.exploratory-run-requested',
						subjectType: 'analysis-run',
						subjectId: id,
						data: {
							analysisRun: {
								configurationSchemaVersion: validated.configurationSchemaVersion,
								configurationSha256: validated.configurationSha256,
								selectedSourceCount: validated.configuration.sourceIds?.length ?? 0,
								statementWeightCount: validated.configuration.statementWeights?.length ?? 0,
								cardAnswerFilterCount: validated.configuration.cardAnswerFilters?.length ?? 0,
								inputVersion: conversation.analysisInputVersion,
								voteVersion: conversation.voteVersion
							}
						},
						occurredAt: now
					})
				);
			});
		} catch (cause) {
			if (isUniqueViolation(cause)) throw new ExploratoryAnalysisError(409, 'active-run');
			throw cause;
		}
		return (await selectRun(database, input.organizationId, input.conversationId, id))!;
	}
});
