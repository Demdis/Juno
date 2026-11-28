import {
	ConversationAnalysisConfigurationError,
	normalizeAndValidateConversationAnalysisConfiguration
} from '$lib/server/conversation-analysis-configuration';
import {
	CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
	hashConversationReportConfiguration,
	type ConversationReportConfigurationV1
} from '$lib/server/conversation-report-configuration';
import {
	normalizeReportName,
	validateReportOutputCardIds
} from '$lib/server/conversation-report-presentation';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationExploratoryAnalysisRuns,
	conversationReportAnalysisRequests,
	conversationReportPublications,
	conversationReportRevisions,
	conversationReports,
	conversations,
	conversationSurfaceContent,
	organizationEvents,
	type ConversationReportVisibility
} from '$lib/server/db/organization/schema';
import { createOrganizationEventRecord } from '$lib/server/organization-events';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';

export type ConversationReport = {
	id: string;
	organizationId: string;
	conversationId: string;
	locator: string;
	visibility: ConversationReportVisibility;
	internalNote: string | null;
	name: string | null;
	outputCardIds: string[];
	configuration: ConversationReportConfigurationV1;
	configurationSchemaVersion: number;
	configurationRevision: number;
	renderMode: 'canonical' | 'custom';
	isRefreshing: boolean;
	lastSuccessfulAt: Date | null;
	lastErrorCode: string | null;
	isAmbassadorReport: boolean;
	createdAt: Date;
	updatedAt: Date;
};

export type ConversationReportErrorCode =
	| 'note-too-long'
	| 'run-not-ready'
	| 'not-found'
	| 'stale'
	| 'configuration-invalid'
	| 'source-not-found'
	| 'statement-not-found'
	| 'card-answer-filter-invalid';

export class ConversationReportError extends Error {
	constructor(
		readonly status: 400 | 404 | 409,
		readonly code: ConversationReportErrorCode
	) {
		super(code);
	}
}

const internalNoteMaxLength = 500;

const normalizeInternalNote = (value: string | null | undefined) => {
	const note = value?.trim() || null;
	if (note && Array.from(note).length > internalNoteMaxLength) {
		throw new ConversationReportError(400, 'note-too-long');
	}
	return note;
};

const activeReportWhere = (organizationId: string, conversationId: string, reportId: string) =>
	and(
		eq(conversationReports.organizationId, organizationId),
		eq(conversationReports.conversationId, conversationId),
		eq(conversationReports.id, reportId),
		isNull(conversationReports.deletedAt)
	);

const loadReport = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	reportId: string
): Promise<ConversationReport | undefined> => {
	const [report] = await database
		.select({
			id: conversationReports.id,
			organizationId: conversationReports.organizationId,
			conversationId: conversationReports.conversationId,
			locator: conversationReports.locator,
			visibility: conversationReports.visibility,
			internalNote: conversationReports.internalNote,
			name: conversationReports.name,
			outputCardIds: conversationReports.outputCardIds,
			configuration: conversationReports.configuration,
			configurationSchemaVersion: conversationReports.configurationSchemaVersion,
			configurationRevision: conversationReports.configurationRevision,
			ambassadorAssignmentId: conversationReports.ambassadorAssignmentId,
			createdAt: conversationReports.createdAt,
			updatedAt: conversationReports.updatedAt
		})
		.from(conversationReports)
		.where(activeReportWhere(organizationId, conversationId, reportId))
		.limit(1);
	if (!report) return undefined;
	const [publication, request] = await Promise.all([
		database
			.select({ publishedAt: conversationReportPublications.publishedAt })
			.from(conversationReportPublications)
			.where(
				and(
					eq(conversationReportPublications.organizationId, organizationId),
					eq(conversationReportPublications.conversationId, conversationId),
					eq(conversationReportPublications.reportId, reportId)
				)
			)
			.limit(1),
		database
			.select({
				status: conversationReportAnalysisRequests.status,
				lastErrorCode: conversationReportAnalysisRequests.lastErrorCode
			})
			.from(conversationReportAnalysisRequests)
			.where(
				and(
					eq(conversationReportAnalysisRequests.organizationId, organizationId),
					eq(conversationReportAnalysisRequests.conversationId, conversationId),
					eq(conversationReportAnalysisRequests.reportId, reportId)
				)
			)
			.limit(1)
	]);
	const renderMode = Object.keys(report.configuration).length === 0 ? 'canonical' : 'custom';
	const { ambassadorAssignmentId, ...fields } = report;
	return {
		...fields,
		isAmbassadorReport: ambassadorAssignmentId !== null,
		renderMode,
		isRefreshing: renderMode === 'custom' && request[0]?.status !== 'idle',
		lastSuccessfulAt: publication[0]?.publishedAt ?? null,
		lastErrorCode: request[0]?.lastErrorCode ?? null
	};
};

const queueReportConfigurationAnalysis = async (
	database: OrganizationDb,
	input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		configurationRevision: number;
		requestedAt: Date;
	}
) => {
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
	if (!conversation) throw new ConversationReportError(404, 'not-found');
	const windowId = crypto.randomUUID();
	const requestedAtMs = input.requestedAt.getTime();
	await database
		.insert(conversationReportAnalysisRequests)
		.values({
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			reportId: input.reportId,
			windowId,
			requestRevision: 1,
			status: 'pending',
			reason: 'config-edit',
			targetConfigurationRevision: input.configurationRevision,
			targetInputVersion: conversation.analysisInputVersion,
			targetVoteVersion: conversation.voteVersion,
			publicationGeneration: 1,
			eligibleAt: input.requestedAt,
			updatedAt: input.requestedAt
		})
		.onConflictDoUpdate({
			target: [
				conversationReportAnalysisRequests.organizationId,
				conversationReportAnalysisRequests.conversationId,
				conversationReportAnalysisRequests.reportId
			],
			set: {
				windowId: sql`case when ${conversationReportAnalysisRequests.status} = 'idle' then ${windowId} else ${conversationReportAnalysisRequests.windowId} end`,
				requestRevision: sql`${conversationReportAnalysisRequests.requestRevision} + 1`,
				status: sql`case when ${conversationReportAnalysisRequests.status} = 'idle' then 'pending' else ${conversationReportAnalysisRequests.status} end`,
				reason: sql`case when ${conversationReportAnalysisRequests.status} = 'idle' then 'config-edit' else ${conversationReportAnalysisRequests.reason} end`,
				targetConfigurationRevision: input.configurationRevision,
				targetInputVersion: conversation.analysisInputVersion,
				targetVoteVersion: conversation.voteVersion,
				desiredAlgorithmVersionId: null,
				publicationGeneration: 1,
				eligibleAt: sql`case when ${conversationReportAnalysisRequests.status} = 'pending' then least(${conversationReportAnalysisRequests.eligibleAt}, ${requestedAtMs}) when ${conversationReportAnalysisRequests.status} = 'idle' then ${requestedAtMs} else ${conversationReportAnalysisRequests.eligibleAt} end`,
				dispatchedAt: sql`case when ${conversationReportAnalysisRequests.status} = 'idle' then null else ${conversationReportAnalysisRequests.dispatchedAt} end`,
				hatchetRunId: sql`case when ${conversationReportAnalysisRequests.status} = 'idle' then null else ${conversationReportAnalysisRequests.hatchetRunId} end`,
				lastErrorCode: null,
				lastErrorMessage: null,
				updatedAt: input.requestedAt
			}
		});
};

const isUniqueViolation = (cause: unknown): boolean => {
	if (!cause || typeof cause !== 'object') return false;
	if ('code' in cause && cause.code === '23505') return true;
	return 'cause' in cause && isUniqueViolation(cause.cause);
};

const persistNewReport = async (
	database: OrganizationDb,
	authorization: OrganizationAuthorization,
	input: {
		organizationId: string;
		conversationId: string;
		visibility?: ConversationReportVisibility;
		internalNote?: string | null;
		name?: string | null;
		outputCardIds?: unknown;
		ambassadorAssignmentId?: string;
	},
	configuration: ConversationReportConfigurationV1
) => {
	const internalNote = normalizeInternalNote(input.internalNote);
	const visibility = input.visibility ?? 'public';
	const name = normalizeReportName(input.name);
	const outputCardIds = await validateReportOutputCardIds(
		database,
		input.organizationId,
		input.conversationId,
		input.outputCardIds
	);
	const configurationSha256 = await hashConversationReportConfiguration(configuration);
	for (let attempt = 0; attempt < 3; attempt += 1) {
		const id = crypto.randomUUID();
		const locator = crypto.randomUUID();
		const occurredAt = new Date();
		try {
			await database.transaction(async (transaction) => {
				await transaction.insert(conversationReports).values({
					id,
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					locator,
					visibility,
					internalNote,
					name,
					outputCardIds,
					configuration,
					ambassadorAssignmentId: input.ambassadorAssignmentId ?? null,
					configurationSchemaVersion: CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
					configurationRevision: 1,
					createdByUserId: authorization.user.id,
					updatedByUserId: authorization.user.id,
					createdAt: occurredAt,
					updatedAt: occurredAt
				});
				await transaction.insert(conversationReportRevisions).values({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					reportId: id,
					revision: 1,
					schemaVersion: CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
					configuration,
					sha256: configurationSha256,
					createdByUserId: authorization.user.id,
					createdAt: occurredAt
				});
				if (Object.keys(configuration).length > 0) {
					await queueReportConfigurationAnalysis(transaction as unknown as OrganizationDb, {
						organizationId: input.organizationId,
						conversationId: input.conversationId,
						reportId: id,
						configurationRevision: 1,
						requestedAt: occurredAt
					});
				}
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId: input.organizationId,
						conversationId: input.conversationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'conversation.report.created',
						subjectType: 'report',
						subjectId: id,
						data: {
							report: {
								visibility,
								hasInternalNote: internalNote !== null,
								configurationSchemaVersion: CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION
							}
						},
						occurredAt
					})
				);
			});
			return (await loadReport(database, input.organizationId, input.conversationId, id))!;
		} catch (cause) {
			if (!isUniqueViolation(cause)) throw cause;
			// A concurrent request already created this assignment's single report.
			if (input.ambassadorAssignmentId) {
				const existing = await findAmbassadorOwnSourceReport(
					database,
					input.organizationId,
					input.conversationId,
					input.ambassadorAssignmentId
				);
				if (existing) return existing;
			}
		}
	}
	throw new Error('Unable to allocate a unique report locator.');
};

/** The live (not deleted) own-source report of one ambassador assignment, if any. */
export const findAmbassadorOwnSourceReport = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	assignmentId: string
) => {
	const [row] = await database
		.select({ id: conversationReports.id })
		.from(conversationReports)
		.where(
			and(
				eq(conversationReports.organizationId, organizationId),
				eq(conversationReports.conversationId, conversationId),
				eq(conversationReports.ambassadorAssignmentId, assignmentId),
				isNull(conversationReports.deletedAt)
			)
		)
		.limit(1);
	return row
		? ((await loadReport(database, organizationId, conversationId, row.id)) ?? null)
		: null;
};

/**
 * Create an ambassador's single own-source report. Callers must have resolved the active
 * assignment for the current user; the source and visibility are fixed here, never by input.
 */
export const createAmbassadorOwnSourceReport = async (
	database: OrganizationDb,
	authorization: OrganizationAuthorization,
	input: {
		organizationId: string;
		conversationId: string;
		assignmentId: string;
		sourceId: string;
		name: string;
	}
) =>
	(await findAmbassadorOwnSourceReport(
		database,
		input.organizationId,
		input.conversationId,
		input.assignmentId
	)) ??
	persistNewReport(
		database,
		authorization,
		{
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			visibility: 'public',
			name: input.name,
			ambassadorAssignmentId: input.assignmentId
		},
		{ sourceIds: [input.sourceId] }
	);

export const createConversationReportsRepository = (
	database: OrganizationDb,
	authorization: OrganizationAuthorization
) => ({
	async listReports(organizationId: string, conversationId: string): Promise<ConversationReport[]> {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			report: ['read']
		});
		const rows = await database
			.select({ id: conversationReports.id })
			.from(conversationReports)
			.where(
				and(
					eq(conversationReports.organizationId, organizationId),
					eq(conversationReports.conversationId, conversationId),
					isNull(conversationReports.deletedAt)
				)
			)
			.orderBy(desc(conversationReports.createdAt), desc(conversationReports.id));
		return Promise.all(
			rows.map((row) => loadReport(database, organizationId, conversationId, row.id))
		).then((reports) => reports.filter((report): report is ConversationReport => Boolean(report)));
	},

	async getReport(
		organizationId: string,
		conversationId: string,
		reportId: string
	): Promise<ConversationReport | null> {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			report: ['read']
		});
		return (await loadReport(database, organizationId, conversationId, reportId)) ?? null;
	},

	async createReport(input: {
		organizationId: string;
		conversationId: string;
		visibility?: ConversationReportVisibility;
		internalNote?: string | null;
		name?: string | null;
		outputCardIds?: unknown;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		return persistNewReport(database, authorization, input, {});
	},

	/** Copy only the trusted run's frozen input; never attach its exploratory result/publication. */
	async createReportFromExploratoryRun(input: {
		organizationId: string;
		conversationId: string;
		runId: string;
		name?: string | null;
		visibility?: ConversationReportVisibility;
		outputCardIds?: unknown;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		return database.transaction(async (transaction) => {
			const [run] = await transaction
				.select()
				.from(conversationExploratoryAnalysisRuns)
				.where(
					and(
						eq(conversationExploratoryAnalysisRuns.organizationId, input.organizationId),
						eq(conversationExploratoryAnalysisRuns.conversationId, input.conversationId),
						eq(conversationExploratoryAnalysisRuns.id, input.runId)
					)
				)
				.limit(1);
			if (!run || run.expiresAt.getTime() <= Date.now())
				throw new ConversationReportError(404, 'not-found');
			if (run.status !== 'succeeded') throw new ConversationReportError(409, 'run-not-ready');
			if (run.configurationSchemaVersion !== CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION)
				throw new ConversationReportError(400, 'configuration-invalid');
			// Do not re-normalize historical input into a different configuration. Verify the frozen hash.
			const configuration = run.configuration as ConversationReportConfigurationV1;
			if ((await hashConversationReportConfiguration(configuration)) !== run.configurationSha256)
				throw new ConversationReportError(400, 'configuration-invalid');
			return persistNewReport(
				transaction as unknown as OrganizationDb,
				authorization,
				input,
				configuration
			);
		});
	},

	async updateReportConfiguration(input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		configuration: unknown;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const before = await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		);
		if (!before) throw new ConversationReportError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new ConversationReportError(409, 'stale');
		}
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
				throw new ConversationReportError(400, cause.code);
			}
			throw cause;
		}
		const { configuration, configurationSha256 } = validated;
		if (JSON.stringify(before.configuration) === JSON.stringify(configuration)) return before;
		const configurationRevision = before.configurationRevision + 1;
		const now = new Date();
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationReports)
				.set({
					configuration,
					configurationSchemaVersion: CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
					configurationRevision,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						activeReportWhere(input.organizationId, input.conversationId, input.reportId),
						eq(conversationReports.updatedAt, input.expectedUpdatedAt),
						eq(conversationReports.configurationRevision, before.configurationRevision)
					)
				)
				.returning({ id: conversationReports.id });
			if (!updated) throw new ConversationReportError(409, 'stale');
			await transaction.insert(conversationReportRevisions).values({
				organizationId: input.organizationId,
				conversationId: input.conversationId,
				reportId: input.reportId,
				revision: configurationRevision,
				schemaVersion: CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
				configuration,
				sha256: configurationSha256,
				createdByUserId: authorization.user.id,
				createdAt: now
			});
			if (Object.keys(configuration).length === 0) {
				await transaction
					.delete(conversationReportAnalysisRequests)
					.where(
						and(
							eq(conversationReportAnalysisRequests.organizationId, input.organizationId),
							eq(conversationReportAnalysisRequests.conversationId, input.conversationId),
							eq(conversationReportAnalysisRequests.reportId, input.reportId)
						)
					);
			} else {
				await queueReportConfigurationAnalysis(transaction as unknown as OrganizationDb, {
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					reportId: input.reportId,
					configurationRevision,
					requestedAt: now
				});
			}
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.report.configuration-updated',
					subjectType: 'report',
					subjectId: input.reportId,
					data: {
						report: {
							revisionBefore: before.configurationRevision,
							revisionAfter: configurationRevision,
							wasCanonicalAlias: before.renderMode === 'canonical',
							isCanonicalAlias: Object.keys(configuration).length === 0,
							selectedSourceCount: configuration.sourceIds?.length ?? 0,
							statementWeightCount: configuration.statementWeights?.length ?? 0,
							cardAnswerFilterCount: configuration.cardAnswerFilters?.length ?? 0,
							configurationSchemaVersion: CONVERSATION_REPORT_CONFIGURATION_SCHEMA_VERSION,
							configurationSha256
						}
					},
					occurredAt: now
				})
			);
		});
		return (await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		))!;
	},

	/** Lightweight presentation edits neither revise analysis input nor queue regeneration. */
	async updateReportPresentation(input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		name?: string | null;
		visibility: ConversationReportVisibility;
		outputCardIds?: unknown;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const before = await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		);
		if (!before) throw new ConversationReportError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime())
			throw new ConversationReportError(409, 'stale');
		const name = normalizeReportName(input.name);
		const outputCardIds = await validateReportOutputCardIds(
			database,
			input.organizationId,
			input.conversationId,
			input.outputCardIds
		);
		if (
			before.name === name &&
			before.visibility === input.visibility &&
			JSON.stringify(before.outputCardIds) === JSON.stringify(outputCardIds)
		)
			return before;
		const now = new Date(Math.max(Date.now(), before.updatedAt.getTime() + 1));
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationReports)
				.set({
					name,
					visibility: input.visibility,
					outputCardIds,
					updatedAt: now,
					updatedByUserId: authorization.user.id
				})
				.where(
					and(
						activeReportWhere(input.organizationId, input.conversationId, input.reportId),
						eq(conversationReports.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationReports.id });
			if (!updated) throw new ConversationReportError(409, 'stale');
			// Persist only safe transition metadata, never names, locators, or selected card IDs.
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.report.presentation-updated',
					subjectType: 'report',
					subjectId: input.reportId,
					data: {
						report: {
							visibilityBefore: before.visibility,
							visibilityAfter: input.visibility,
							hadName: before.name !== null,
							hasName: name !== null,
							nameChanged: before.name !== name,
							outputCardsChanged:
								JSON.stringify(before.outputCardIds) !== JSON.stringify(outputCardIds),
							outputCardCountBefore: before.outputCardIds.length,
							outputCardCountAfter: outputCardIds.length
						}
					},
					occurredAt: now
				})
			);
		});
		return (await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		))!;
	},

	async setReportVisibility(input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		visibility: ConversationReportVisibility;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const before = await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		);
		if (!before) throw new ConversationReportError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new ConversationReportError(409, 'stale');
		}
		if (before.visibility === input.visibility) return before;
		const now = new Date();
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationReports)
				.set({
					visibility: input.visibility,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						activeReportWhere(input.organizationId, input.conversationId, input.reportId),
						eq(conversationReports.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationReports.id });
			if (!updated) throw new ConversationReportError(409, 'stale');
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.report.visibility-updated',
					subjectType: 'report',
					subjectId: input.reportId,
					data: {
						report: {
							visibilityBefore: before.visibility,
							visibilityAfter: input.visibility
						}
					},
					occurredAt: now
				})
			);
		});
		return (await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		))!;
	},

	async updateReportNote(input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		internalNote?: string | null;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const before = await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		);
		if (!before) throw new ConversationReportError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new ConversationReportError(409, 'stale');
		}
		const internalNote = normalizeInternalNote(input.internalNote);
		if (before.internalNote === internalNote) return before;
		const now = new Date();
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationReports)
				.set({
					internalNote,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						activeReportWhere(input.organizationId, input.conversationId, input.reportId),
						eq(conversationReports.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationReports.id });
			if (!updated) throw new ConversationReportError(409, 'stale');
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.report.note-updated',
					subjectType: 'report',
					subjectId: input.reportId,
					data: {
						report: {
							hadInternalNote: before.internalNote !== null,
							hasInternalNote: internalNote !== null
						}
					},
					occurredAt: now
				})
			);
		});
		return (await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		))!;
	},

	async deleteReport(input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const before = await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		);
		if (!before) throw new ConversationReportError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new ConversationReportError(409, 'stale');
		}
		const now = new Date();
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationReports)
				.set({
					deletedAt: now,
					deletedByUserId: authorization.user.id,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						activeReportWhere(input.organizationId, input.conversationId, input.reportId),
						eq(conversationReports.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationReports.id });
			if (!updated) throw new ConversationReportError(409, 'stale');
			await transaction
				.delete(conversationReportAnalysisRequests)
				.where(
					and(
						eq(conversationReportAnalysisRequests.organizationId, input.organizationId),
						eq(conversationReportAnalysisRequests.conversationId, input.conversationId),
						eq(conversationReportAnalysisRequests.reportId, input.reportId)
					)
				);
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.report.deleted',
					subjectType: 'report',
					subjectId: input.reportId,
					data: {
						report: {
							visibility: before.visibility,
							hadInternalNote: before.internalNote !== null
						}
					},
					occurredAt: now
				})
			);
		});
	},

	async resolveForViewing(organizationId: string, conversationSlug: string, locator: string) {
		const [resolved] = await database
			.select({
				reportId: conversationReports.id,
				reportName: conversationReports.name,
				outputCardIds: conversationReports.outputCardIds,
				conversationId: conversations.id,
				visibility: conversationReports.visibility,
				title: conversations.title,
				defaultLanguage: conversations.defaultLanguage,
				additionalLanguages: conversations.additionalLanguages,
				usesCanonicalAnalysis: sql<boolean>`${conversationReports.configuration} = '{}'::jsonb`,
				activeResultId: conversationReportPublications.activeResultId
			})
			.from(conversationReports)
			.innerJoin(
				conversations,
				and(
					eq(conversations.organizationId, conversationReports.organizationId),
					eq(conversations.id, conversationReports.conversationId)
				)
			)
			.leftJoin(
				conversationReportPublications,
				and(
					eq(conversationReportPublications.organizationId, conversationReports.organizationId),
					eq(conversationReportPublications.conversationId, conversationReports.conversationId),
					eq(conversationReportPublications.reportId, conversationReports.id)
				)
			)
			.where(
				and(
					eq(conversationReports.organizationId, organizationId),
					eq(conversations.slug, conversationSlug),
					eq(conversationReports.locator, locator),
					isNull(conversationReports.deletedAt)
				)
			)
			.limit(1);
		if (!resolved) return null;

		const contentRows = await database
			.select({
				language: conversationSurfaceContent.language,
				headerMarkdown: conversationSurfaceContent.headerMarkdown,
				footerMarkdown: conversationSurfaceContent.footerMarkdown
			})
			.from(conversationSurfaceContent)
			.where(
				and(
					eq(conversationSurfaceContent.organizationId, organizationId),
					eq(conversationSurfaceContent.conversationId, resolved.conversationId),
					eq(conversationSurfaceContent.surface, 'report')
				)
			);
		return {
			...resolved,
			reportContent: Object.fromEntries(
				contentRows.map(({ language, headerMarkdown, footerMarkdown }) => [
					language,
					{ headerMarkdown, footerMarkdown }
				])
			)
		};
	}
});
