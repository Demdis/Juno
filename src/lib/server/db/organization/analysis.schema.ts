import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import {
	unique,
	check,
	foreignKey,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	real,
	text,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import { conversations, statements } from './conversations.schema';
import { conversationReportRevisions, conversationReports } from './conversation-reports.schema';
import { participants } from './participants.schema';

const currentTimestamp = timestampMsDefault;

export type AnalysisJobPurpose = 'canonical' | 'report' | 'exploratory';

export const analysisAlgorithmVersions = pgTable(
	'analysis_algorithm_version',
	{
		id: text('id').primaryKey(),
		kind: text('kind', { enum: ['clustering'] }).notNull(),
		version: text('version').notNull(),
		publicationGeneration: integer('publication_generation').notNull(),
		inputSchemaVersion: integer('input_schema_version').notNull(),
		outputSchemaVersion: integer('output_schema_version').notNull(),
		selectionStrategyVersion: text('selection_strategy_version').notNull(),
		workerImageDigest: text('worker_image_digest').notNull(),
		configuration: jsonb('configuration').$type<Record<string, unknown>>(),
		configurationSha256: text('configuration_sha256').notNull(),
		createdAt: timestampMs('created_at').default(currentTimestamp).notNull(),
		retiredAt: timestampMs('retired_at')
	},
	(table) => [
		unique('analysis_algorithm_version_kind_version_uidx').on(table.kind, table.version),
		unique('analysis_algorithm_version_generation_uidx').on(table.publicationGeneration),
		check('analysis_algorithm_version_kind_check', sql`${table.kind} = 'clustering'`),
		check(
			'analysis_algorithm_version_publication_generation_check',
			sql`${table.publicationGeneration} >= 0`
		),
		check(
			'analysis_algorithm_version_configuration_json_check',
			sql`${table.configuration} is null or jsonb_typeof(${table.configuration}) is not null`
		),
		check(
			'analysis_algorithm_version_configuration_sha256_check',
			sql`length(${table.configurationSha256}) = 64 and ${table.configurationSha256} !~ '[^0-9a-f]'`
		)
	]
);

export const conversationAnalysisRequests = pgTable(
	'conversation_analysis_request',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		windowId: text('window_id'),
		requestRevision: integer('request_revision').notNull(),
		status: text('status', {
			enum: ['idle', 'pending', 'dispatched', 'processing']
		}).notNull(),
		reason: text('reason', {
			enum: ['vote-window', 'manual', 'closure', 'algorithm-upgrade', 'reconcile']
		}),
		targetInputVersion: integer('target_input_version').notNull(),
		targetVoteVersion: integer('target_vote_version').notNull(),
		desiredAlgorithmVersionId: text('desired_algorithm_version_id').references(
			() => analysisAlgorithmVersions.id,
			{ onDelete: 'restrict' }
		),
		publicationGeneration: integer('publication_generation').notNull(),
		eligibleAt: timestampMs('eligible_at'),
		dispatchedAt: timestampMs('dispatched_at'),
		hatchetRunId: text('hatchet_run_id'),
		lastCompletedInputVersion: integer('last_completed_input_version'),
		lastCompletedAt: timestampMs('last_completed_at'),
		lastErrorCode: text('last_error_code'),
		lastErrorMessage: text('last_error_message'),
		updatedAt: timestampMs('updated_at')
			.default(currentTimestamp)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_analysis_request_pk',
			columns: [table.organizationId, table.conversationId]
		}),
		uniqueIndex('conversation_analysis_request_window_uidx')
			.on(table.organizationId, table.windowId)
			.where(sql`${table.windowId} is not null`),
		index('conversation_analysis_request_eligible_reconciliation_idx').on(
			table.status,
			table.eligibleAt,
			table.organizationId,
			table.conversationId
		),
		index('conversation_analysis_request_stale_reconciliation_idx').on(
			table.status,
			table.updatedAt,
			table.organizationId,
			table.conversationId
		),
		foreignKey({
			name: 'conversation_analysis_request_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		check(
			'conversation_analysis_request_request_revision_check',
			sql`${table.requestRevision} >= 0`
		),
		check(
			'conversation_analysis_request_status_check',
			sql`${table.status} in ('idle', 'pending', 'dispatched', 'processing')`
		),
		check(
			'conversation_analysis_request_reason_check',
			sql`${table.reason} is null or ${table.reason} in ('vote-window', 'manual', 'closure', 'algorithm-upgrade', 'reconcile')`
		),
		check(
			'conversation_analysis_request_target_input_version_check',
			sql`${table.targetInputVersion} >= 0`
		),
		check(
			'conversation_analysis_request_target_vote_version_check',
			sql`${table.targetVoteVersion} >= 0 and ${table.targetVoteVersion} <= ${table.targetInputVersion}`
		),
		check(
			'conversation_analysis_request_publication_generation_check',
			sql`${table.publicationGeneration} >= 0`
		),
		check(
			'conversation_analysis_request_last_completed_input_version_check',
			sql`${table.lastCompletedInputVersion} is null or ${table.lastCompletedInputVersion} >= 0`
		),
		check(
			'conversation_analysis_request_status_shape_check',
			sql`(
				(${table.status} = 'idle'
					and ${table.windowId} is null
					and ${table.reason} is null
					and ${table.eligibleAt} is null
					and ${table.dispatchedAt} is null
					and ${table.hatchetRunId} is null)
				or (${table.status} = 'pending'
					and ${table.windowId} is not null
					and ${table.reason} is not null
					and ${table.eligibleAt} is not null
					and ${table.dispatchedAt} is null
					and ${table.hatchetRunId} is null)
				or (${table.status} in ('dispatched', 'processing')
					and ${table.windowId} is not null
					and ${table.reason} is not null
					and ${table.eligibleAt} is not null
					and ${table.dispatchedAt} is not null
					and ${table.hatchetRunId} is not null)
			)`
		)
	]
);

export const conversationReportAnalysisRequests = pgTable(
	'conversation_report_analysis_request',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		reportId: text('report_id').notNull(),
		windowId: text('window_id'),
		requestRevision: integer('request_revision').notNull(),
		status: text('status', {
			enum: ['idle', 'pending', 'dispatched', 'processing']
		}).notNull(),
		reason: text('reason', {
			enum: ['config-edit', 'vote-window', 'reconcile']
		}),
		targetConfigurationRevision: integer('target_configuration_revision').notNull(),
		targetInputVersion: integer('target_input_version').notNull(),
		targetVoteVersion: integer('target_vote_version').notNull(),
		desiredAlgorithmVersionId: text('desired_algorithm_version_id').references(
			() => analysisAlgorithmVersions.id,
			{ onDelete: 'restrict' }
		),
		publicationGeneration: integer('publication_generation').notNull(),
		eligibleAt: timestampMs('eligible_at'),
		dispatchedAt: timestampMs('dispatched_at'),
		hatchetRunId: text('hatchet_run_id'),
		lastCompletedConfigurationRevision: integer('last_completed_configuration_revision'),
		lastCompletedInputVersion: integer('last_completed_input_version'),
		lastCompletedAt: timestampMs('last_completed_at'),
		lastErrorCode: text('last_error_code'),
		lastErrorMessage: text('last_error_message'),
		updatedAt: timestampMs('updated_at')
			.default(currentTimestamp)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_report_analysis_request_pk',
			columns: [table.organizationId, table.conversationId, table.reportId]
		}),
		uniqueIndex('conversation_report_analysis_request_window_uidx')
			.on(table.organizationId, table.windowId)
			.where(sql`${table.windowId} is not null`),
		index('conversation_report_analysis_request_eligible_reconciliation_idx').on(
			table.status,
			table.eligibleAt,
			table.organizationId,
			table.conversationId,
			table.reportId
		),
		index('conversation_report_analysis_request_stale_reconciliation_idx').on(
			table.status,
			table.updatedAt,
			table.organizationId,
			table.conversationId,
			table.reportId
		),
		foreignKey({
			name: 'conversation_report_analysis_request_report_fk',
			columns: [table.organizationId, table.conversationId, table.reportId],
			foreignColumns: [
				conversationReports.organizationId,
				conversationReports.conversationId,
				conversationReports.id
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'conversation_report_analysis_request_target_revision_fk',
			columns: [
				table.organizationId,
				table.conversationId,
				table.reportId,
				table.targetConfigurationRevision
			],
			foreignColumns: [
				conversationReportRevisions.organizationId,
				conversationReportRevisions.conversationId,
				conversationReportRevisions.reportId,
				conversationReportRevisions.revision
			]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_report_analysis_request_last_completed_revision_fk',
			columns: [
				table.organizationId,
				table.conversationId,
				table.reportId,
				table.lastCompletedConfigurationRevision
			],
			foreignColumns: [
				conversationReportRevisions.organizationId,
				conversationReportRevisions.conversationId,
				conversationReportRevisions.reportId,
				conversationReportRevisions.revision
			]
		}).onDelete('restrict'),
		check(
			'conversation_report_analysis_request_request_revision_check',
			sql`${table.requestRevision} >= 0`
		),
		check(
			'conversation_report_analysis_request_status_check',
			sql`${table.status} in ('idle', 'pending', 'dispatched', 'processing')`
		),
		check(
			'conversation_report_analysis_request_reason_check',
			sql`${table.reason} is null or ${table.reason} in ('config-edit', 'vote-window', 'reconcile')`
		),
		check(
			'conversation_report_analysis_request_target_configuration_revision_check',
			sql`${table.targetConfigurationRevision} > 0`
		),
		check(
			'conversation_report_analysis_request_target_input_version_check',
			sql`${table.targetInputVersion} >= 0`
		),
		check(
			'conversation_report_analysis_request_target_vote_version_check',
			sql`${table.targetVoteVersion} >= 0 and ${table.targetVoteVersion} <= ${table.targetInputVersion}`
		),
		check(
			'conversation_report_analysis_request_publication_generation_check',
			sql`${table.publicationGeneration} >= 0`
		),
		check(
			'conversation_report_analysis_request_last_completed_configuration_revision_check',
			sql`${table.lastCompletedConfigurationRevision} is null or ${table.lastCompletedConfigurationRevision} > 0`
		),
		check(
			'conversation_report_analysis_request_last_completed_input_version_check',
			sql`${table.lastCompletedInputVersion} is null or ${table.lastCompletedInputVersion} >= 0`
		),
		check(
			'conversation_report_analysis_request_completion_shape_check',
			sql`(${table.lastCompletedAt} is null and ${table.lastCompletedConfigurationRevision} is null and ${table.lastCompletedInputVersion} is null)
				or (${table.lastCompletedAt} is not null and ${table.lastCompletedConfigurationRevision} is not null and ${table.lastCompletedInputVersion} is not null)`
		),
		check(
			'conversation_report_analysis_request_status_shape_check',
			sql`(
				(${table.status} = 'idle'
					and ${table.windowId} is null
					and ${table.reason} is null
					and ${table.eligibleAt} is null
					and ${table.dispatchedAt} is null
					and ${table.hatchetRunId} is null)
				or (${table.status} = 'pending'
					and ${table.windowId} is not null
					and ${table.reason} is not null
					and ${table.eligibleAt} is not null
					and ${table.dispatchedAt} is null
					and ${table.hatchetRunId} is null)
				or (${table.status} in ('dispatched', 'processing')
					and ${table.windowId} is not null
					and ${table.reason} is not null
					and ${table.eligibleAt} is not null
					and ${table.dispatchedAt} is not null
					and ${table.hatchetRunId} is not null)
			)`
		)
	]
);

export const conversationExploratoryAnalysisRuns = pgTable(
	'conversation_exploratory_analysis_run',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		requestedByUserId: text('requested_by_user_id').notNull(),
		configuration: jsonb('configuration').$type<Record<string, unknown>>().notNull(),
		configurationSchemaVersion: integer('configuration_schema_version').notNull(),
		configurationSha256: text('configuration_sha256').notNull(),
		targetInputVersion: integer('target_input_version').notNull(),
		targetVoteVersion: integer('target_vote_version').notNull(),
		desiredAlgorithmVersionId: text('desired_algorithm_version_id').references(
			() => analysisAlgorithmVersions.id,
			{ onDelete: 'restrict' }
		),
		publicationGeneration: integer('publication_generation').notNull(),
		status: text('status', {
			enum: ['pending', 'dispatched', 'processing', 'succeeded', 'insufficient-data', 'failed']
		}).notNull(),
		hatchetRunId: text('hatchet_run_id'),
		errorCode: text('error_code'),
		errorMessage: text('error_message'),
		requestedAt: timestampMs('requested_at').default(currentTimestamp).notNull(),
		dispatchedAt: timestampMs('dispatched_at'),
		startedAt: timestampMs('started_at'),
		completedAt: timestampMs('completed_at'),
		updatedAt: timestampMs('updated_at')
			.default(currentTimestamp)
			.$onUpdate(() => new Date())
			.notNull(),
		expiresAt: timestampMs('expires_at').notNull()
	},
	(table) => [
		unique('conversation_exploratory_analysis_run_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		uniqueIndex('conversation_exploratory_analysis_run_actor_active_uidx')
			.on(table.organizationId, table.conversationId, table.requestedByUserId)
			.where(sql`${table.status} in ('pending', 'dispatched', 'processing')`),
		index('conversation_exploratory_analysis_run_history_idx').on(
			table.organizationId,
			table.conversationId,
			table.requestedAt,
			table.id
		),
		index('conversation_exploratory_analysis_run_reconciliation_idx').on(
			table.status,
			table.updatedAt,
			table.organizationId,
			table.conversationId
		),
		index('conversation_exploratory_analysis_run_retention_idx').on(table.status, table.expiresAt),
		foreignKey({
			name: 'conversation_exploratory_analysis_run_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		check(
			'conversation_exploratory_analysis_run_configuration_json_check',
			sql`jsonb_typeof(${table.configuration}) = 'object'`
		),
		check(
			'conversation_exploratory_analysis_run_configuration_schema_version_check',
			sql`${table.configurationSchemaVersion} > 0`
		),
		check(
			'conversation_exploratory_analysis_run_configuration_sha256_check',
			sql`length(${table.configurationSha256}) = 64 and ${table.configurationSha256} !~ '[^0-9a-f]'`
		),
		check(
			'conversation_exploratory_analysis_run_target_input_version_check',
			sql`${table.targetInputVersion} >= 0`
		),
		check(
			'conversation_exploratory_analysis_run_target_vote_version_check',
			sql`${table.targetVoteVersion} >= 0 and ${table.targetVoteVersion} <= ${table.targetInputVersion}`
		),
		check(
			'conversation_exploratory_analysis_run_publication_generation_check',
			sql`${table.publicationGeneration} >= 0`
		),
		check(
			'conversation_exploratory_analysis_run_status_check',
			sql`${table.status} in ('pending', 'dispatched', 'processing', 'succeeded', 'insufficient-data', 'failed')`
		),
		check(
			'conversation_exploratory_analysis_run_completion_shape_check',
			sql`(${table.status} in ('pending', 'dispatched', 'processing') and ${table.completedAt} is null)
				or (${table.status} in ('succeeded', 'insufficient-data', 'failed') and ${table.completedAt} is not null)`
		),
		check(
			'conversation_exploratory_analysis_run_expiry_check',
			sql`${table.expiresAt} > ${table.requestedAt}`
		)
	]
);

export const analysisJobs = pgTable(
	'analysis_job',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		purpose: text('purpose').$type<AnalysisJobPurpose>().default('canonical').notNull(),
		reportId: text('report_id'),
		reportConfigurationRevision: integer('report_configuration_revision'),
		exploratoryRunId: text('exploratory_run_id'),
		configurationSha256: text('configuration_sha256'),
		windowId: text('window_id').notNull(),
		requestRevision: integer('request_revision').notNull(),
		analysisInputVersion: integer('analysis_input_version').notNull(),
		sourceVoteVersion: integer('source_vote_version').notNull(),
		algorithmVersionId: text('algorithm_version_id')
			.notNull()
			.references(() => analysisAlgorithmVersions.id, { onDelete: 'restrict' }),
		publicationGeneration: integer('publication_generation').notNull(),
		status: text('status', {
			enum: [
				'queued',
				'running',
				'succeeded',
				'insufficient-data',
				'failed',
				'cancelled',
				'superseded'
			]
		}).notNull(),
		hatchetRunId: text('hatchet_run_id'),
		startedAt: timestampMs('started_at'),
		completedAt: timestampMs('completed_at'),
		errorCode: text('error_code'),
		errorMessage: text('error_message'),
		createdAt: timestampMs('created_at').default(currentTimestamp).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(currentTimestamp)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		unique('analysis_job_tenant_id_uidx').on(table.organizationId, table.conversationId, table.id),
		uniqueIndex('analysis_job_canonical_domain_identity_uidx')
			.on(
				table.organizationId,
				table.conversationId,
				table.analysisInputVersion,
				table.algorithmVersionId,
				table.publicationGeneration
			)
			.where(sql`${table.purpose} = 'canonical'`),
		uniqueIndex('analysis_job_report_domain_identity_uidx')
			.on(
				table.organizationId,
				table.conversationId,
				table.reportId,
				table.reportConfigurationRevision,
				table.analysisInputVersion,
				table.algorithmVersionId,
				table.publicationGeneration
			)
			.where(sql`${table.purpose} = 'report'`),
		uniqueIndex('analysis_job_exploratory_run_uidx')
			.on(table.organizationId, table.conversationId, table.exploratoryRunId)
			.where(sql`${table.purpose} = 'exploratory'`),
		index('analysis_job_history_idx').on(
			table.organizationId,
			table.conversationId,
			table.createdAt
		),
		index('analysis_job_status_idx').on(
			table.status,
			table.updatedAt,
			table.organizationId,
			table.conversationId
		),
		index('analysis_job_hatchet_run_idx').on(table.hatchetRunId),
		foreignKey({
			name: 'analysis_job_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		foreignKey({
			name: 'analysis_job_exploratory_run_fk',
			columns: [table.organizationId, table.conversationId, table.exploratoryRunId],
			foreignColumns: [
				conversationExploratoryAnalysisRuns.organizationId,
				conversationExploratoryAnalysisRuns.conversationId,
				conversationExploratoryAnalysisRuns.id
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'analysis_job_report_revision_fk',
			columns: [
				table.organizationId,
				table.conversationId,
				table.reportId,
				table.reportConfigurationRevision
			],
			foreignColumns: [
				conversationReportRevisions.organizationId,
				conversationReportRevisions.conversationId,
				conversationReportRevisions.reportId,
				conversationReportRevisions.revision
			]
		}).onDelete('restrict'),
		check(
			'analysis_job_purpose_check',
			sql`${table.purpose} in ('canonical', 'report', 'exploratory')`
		),
		check(
			'analysis_job_purpose_shape_check',
			sql`(
				(${table.purpose} = 'canonical'
					and ${table.reportId} is null
					and ${table.reportConfigurationRevision} is null
					and ${table.exploratoryRunId} is null
					and ${table.configurationSha256} is null)
				or (${table.purpose} = 'report'
					and ${table.reportId} is not null
					and ${table.reportConfigurationRevision} is not null
					and ${table.exploratoryRunId} is null
					and ${table.configurationSha256} is not null)
				or (${table.purpose} = 'exploratory'
					and ${table.reportId} is null
					and ${table.reportConfigurationRevision} is null
					and ${table.exploratoryRunId} is not null
					and ${table.configurationSha256} is not null)
			)`
		),
		check(
			'analysis_job_configuration_sha256_check',
			sql`${table.configurationSha256} is null or (length(${table.configurationSha256}) = 64 and ${table.configurationSha256} !~ '[^0-9a-f]')`
		),
		check('analysis_job_request_revision_check', sql`${table.requestRevision} >= 0`),
		check('analysis_job_analysis_input_version_check', sql`${table.analysisInputVersion} >= 0`),
		check(
			'analysis_job_source_vote_version_check',
			sql`${table.sourceVoteVersion} >= 0 and ${table.sourceVoteVersion} <= ${table.analysisInputVersion}`
		),
		check('analysis_job_publication_generation_check', sql`${table.publicationGeneration} >= 0`),
		check(
			'analysis_job_status_check',
			sql`${table.status} in ('queued', 'running', 'succeeded', 'insufficient-data', 'failed', 'cancelled', 'superseded')`
		)
	]
);

export const analysisJobAttempts = pgTable(
	'analysis_job_attempt',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		jobId: text('job_id').notNull(),
		attemptNumber: integer('attempt_number').notNull(),
		status: text('status', {
			enum: ['active', 'succeeded', 'failed', 'expired', 'cancelled']
		}).notNull(),
		fencingTokenSha256: text('fencing_token_sha256').notNull(),
		leaseExpiresAt: timestampMs('lease_expires_at').notNull(),
		claimedAt: timestampMs('claimed_at').notNull(),
		heartbeatAt: timestampMs('heartbeat_at').notNull(),
		completedAt: timestampMs('completed_at'),
		errorCode: text('error_code'),
		errorMessage: text('error_message')
	},
	(table) => [
		unique('analysis_job_attempt_tenant_job_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.jobId,
			table.id
		),
		unique('analysis_job_attempt_number_uidx').on(
			table.organizationId,
			table.conversationId,
			table.jobId,
			table.attemptNumber
		),
		index('analysis_job_attempt_lease_reconciliation_idx').on(
			table.status,
			table.leaseExpiresAt,
			table.organizationId,
			table.conversationId,
			table.jobId
		),
		foreignKey({
			name: 'analysis_job_attempt_job_fk',
			columns: [table.organizationId, table.conversationId, table.jobId],
			foreignColumns: [analysisJobs.organizationId, analysisJobs.conversationId, analysisJobs.id]
		}).onDelete('cascade'),
		check('analysis_job_attempt_number_check', sql`${table.attemptNumber} > 0`),
		check(
			'analysis_job_attempt_status_check',
			sql`${table.status} in ('active', 'succeeded', 'failed', 'expired', 'cancelled')`
		),
		check(
			'analysis_job_attempt_fencing_token_sha256_check',
			sql`length(${table.fencingTokenSha256}) = 64 and ${table.fencingTokenSha256} !~ '[^0-9a-f]'`
		)
	]
);

export const analysisArtifacts = pgTable(
	'analysis_artifact',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		jobId: text('job_id').notNull(),
		attemptId: text('attempt_id'),
		kind: text('kind', {
			enum: ['input-data', 'input-manifest', 'result-data', 'result-manifest', 'diagnostics']
		}).notNull(),
		objectKey: text('object_key').notNull(),
		schemaVersion: integer('schema_version').notNull(),
		mediaType: text('media_type').notNull(),
		contentEncoding: text('content_encoding'),
		content: text('content'),
		byteSize: integer('byte_size').notNull(),
		sha256: text('sha256').notNull(),
		etag: text('etag'),
		rowCount: integer('row_count'),
		createdAt: timestampMs('created_at').default(currentTimestamp).notNull(),
		verifiedAt: timestampMs('verified_at')
	},
	(table) => [
		unique('analysis_artifact_object_key_uidx').on(table.objectKey),
		unique('analysis_artifact_tenant_job_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.jobId,
			table.id
		),
		uniqueIndex('analysis_artifact_input_kind_uidx')
			.on(table.organizationId, table.conversationId, table.jobId, table.kind)
			.where(sql`${table.attemptId} is null`),
		uniqueIndex('analysis_artifact_attempt_kind_uidx')
			.on(table.organizationId, table.conversationId, table.jobId, table.attemptId, table.kind)
			.where(sql`${table.attemptId} is not null`),
		foreignKey({
			name: 'analysis_artifact_job_fk',
			columns: [table.organizationId, table.conversationId, table.jobId],
			foreignColumns: [analysisJobs.organizationId, analysisJobs.conversationId, analysisJobs.id]
		}).onDelete('cascade'),
		foreignKey({
			name: 'analysis_artifact_attempt_fk',
			columns: [table.organizationId, table.conversationId, table.jobId, table.attemptId],
			foreignColumns: [
				analysisJobAttempts.organizationId,
				analysisJobAttempts.conversationId,
				analysisJobAttempts.jobId,
				analysisJobAttempts.id
			]
		}).onDelete('cascade'),
		check(
			'analysis_artifact_kind_check',
			sql`${table.kind} in ('input-data', 'input-manifest', 'result-data', 'result-manifest', 'diagnostics')`
		),
		check('analysis_artifact_schema_version_check', sql`${table.schemaVersion} >= 0`),
		check('analysis_artifact_byte_size_check', sql`${table.byteSize} >= 0`),
		check(
			'analysis_artifact_sha256_check',
			sql`length(${table.sha256}) = 64 and ${table.sha256} !~ '[^0-9a-f]'`
		),
		check(
			'analysis_artifact_row_count_check',
			sql`${table.rowCount} is null or ${table.rowCount} >= 0`
		),
		check(
			'analysis_artifact_attempt_shape_check',
			sql`(
				(${table.kind} in ('input-data', 'input-manifest') and ${table.attemptId} is null)
				or (${table.kind} in ('result-data', 'result-manifest', 'diagnostics') and ${table.attemptId} is not null)
			)`
		)
	]
);

export const analysisResults = pgTable(
	'analysis_result',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		jobId: text('job_id').notNull(),
		attemptId: text('attempt_id').notNull(),
		status: text('status', { enum: ['staging', 'ready', 'rejected'] }).notNull(),
		analysisInputVersion: integer('analysis_input_version').notNull(),
		sourceVoteVersion: integer('source_vote_version').notNull(),
		algorithmVersionId: text('algorithm_version_id')
			.notNull()
			.references(() => analysisAlgorithmVersions.id, { onDelete: 'restrict' }),
		publicationGeneration: integer('publication_generation').notNull(),
		resultArtifactId: text('result_artifact_id').notNull(),
		resultManifestArtifactId: text('result_manifest_artifact_id').notNull(),
		participantCount: integer('participant_count').notNull(),
		participantsClustered: integer('participants_clustered').notNull(),
		voteCount: integer('vote_count').notNull(),
		statementCount: integer('statement_count').notNull(),
		clusterCount: integer('cluster_count').notNull(),
		expectedClusterProjectionCount: integer('expected_cluster_projection_count').notNull(),
		expectedParticipantProjectionCount: integer('expected_participant_projection_count').notNull(),
		expectedStatementProjectionCount: integer('expected_statement_projection_count').notNull(),
		expectedClusterStatementProjectionCount: integer(
			'expected_cluster_statement_projection_count'
		).notNull(),
		lastVoteAt: timestampMs('last_vote_at'),
		generatedAt: timestampMs('generated_at').notNull(),
		validatedAt: timestampMs('validated_at'),
		projectionVerifiedAt: timestampMs('projection_verified_at'),
		rejectionCode: text('rejection_code'),
		rejectionMessage: text('rejection_message'),
		retentionClass: text('retention_class', {
			enum: ['transient', 'standard', 'milestone', 'final']
		})
			.default('standard')
			.notNull(),
		pinnedAt: timestampMs('pinned_at'),
		supersededAt: timestampMs('superseded_at'),
		deleteAfter: timestampMs('delete_after')
	},
	(table) => [
		unique('analysis_result_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('analysis_result_job_attempt_uidx').on(
			table.organizationId,
			table.conversationId,
			table.jobId,
			table.attemptId
		),
		index('analysis_result_history_idx').on(
			table.organizationId,
			table.conversationId,
			table.generatedAt
		),
		index('analysis_result_retention_idx').on(
			table.retentionClass,
			table.deleteAfter,
			table.organizationId,
			table.conversationId
		),
		foreignKey({
			name: 'analysis_result_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		foreignKey({
			name: 'analysis_result_job_fk',
			columns: [table.organizationId, table.conversationId, table.jobId],
			foreignColumns: [analysisJobs.organizationId, analysisJobs.conversationId, analysisJobs.id]
		}).onDelete('cascade'),
		foreignKey({
			name: 'analysis_result_attempt_fk',
			columns: [table.organizationId, table.conversationId, table.jobId, table.attemptId],
			foreignColumns: [
				analysisJobAttempts.organizationId,
				analysisJobAttempts.conversationId,
				analysisJobAttempts.jobId,
				analysisJobAttempts.id
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'analysis_result_data_artifact_fk',
			columns: [table.organizationId, table.conversationId, table.jobId, table.resultArtifactId],
			foreignColumns: [
				analysisArtifacts.organizationId,
				analysisArtifacts.conversationId,
				analysisArtifacts.jobId,
				analysisArtifacts.id
			]
		}).onDelete('restrict'),
		foreignKey({
			name: 'analysis_result_manifest_artifact_fk',
			columns: [
				table.organizationId,
				table.conversationId,
				table.jobId,
				table.resultManifestArtifactId
			],
			foreignColumns: [
				analysisArtifacts.organizationId,
				analysisArtifacts.conversationId,
				analysisArtifacts.jobId,
				analysisArtifacts.id
			]
		}).onDelete('restrict'),
		check('analysis_result_status_check', sql`${table.status} in ('staging', 'ready', 'rejected')`),
		check('analysis_result_analysis_input_version_check', sql`${table.analysisInputVersion} >= 0`),
		check(
			'analysis_result_source_vote_version_check',
			sql`${table.sourceVoteVersion} >= 0 and ${table.sourceVoteVersion} <= ${table.analysisInputVersion}`
		),
		check('analysis_result_publication_generation_check', sql`${table.publicationGeneration} >= 0`),
		check(
			'analysis_result_counts_check',
			sql`${table.participantCount} >= 0
				and ${table.participantsClustered} >= 0
				and ${table.participantsClustered} <= ${table.participantCount}
				and ${table.voteCount} >= 0
				and ${table.statementCount} >= 0
				and ${table.clusterCount} >= 0
				and ${table.expectedClusterProjectionCount} >= 0
				and ${table.expectedParticipantProjectionCount} >= 0
				and ${table.expectedStatementProjectionCount} >= 0
				and ${table.expectedClusterStatementProjectionCount} >= 0`
		),
		check(
			'analysis_result_retention_class_check',
			sql`${table.retentionClass} in ('transient', 'standard', 'milestone', 'final')`
		),
		check(
			'analysis_result_ready_shape_check',
			sql`${table.status} <> 'ready' or (${table.validatedAt} is not null and ${table.projectionVerifiedAt} is not null)`
		)
	]
);

export const conversationExploratoryAnalysisRunResults = pgTable(
	'conversation_exploratory_analysis_run_result',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		runId: text('run_id').notNull(),
		resultId: text('result_id').notNull(),
		attachedAt: timestampMs('attached_at').default(currentTimestamp).notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_exploratory_analysis_run_result_pk',
			columns: [table.organizationId, table.conversationId, table.runId]
		}),
		unique('conversation_exploratory_analysis_run_result_result_uidx').on(
			table.organizationId,
			table.conversationId,
			table.resultId
		),
		foreignKey({
			name: 'conversation_exploratory_analysis_run_result_run_fk',
			columns: [table.organizationId, table.conversationId, table.runId],
			foreignColumns: [
				conversationExploratoryAnalysisRuns.organizationId,
				conversationExploratoryAnalysisRuns.conversationId,
				conversationExploratoryAnalysisRuns.id
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'conversation_exploratory_analysis_run_result_result_fk',
			columns: [table.organizationId, table.conversationId, table.resultId],
			foreignColumns: [
				analysisResults.organizationId,
				analysisResults.conversationId,
				analysisResults.id
			]
		}).onDelete('cascade')
	]
);

export const conversationAnalysisPublications = pgTable(
	'conversation_analysis_publication',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		activeResultId: text('active_result_id').notNull(),
		revision: integer('revision').notNull(),
		publishedAt: timestampMs('published_at').notNull(),
		updatedAt: timestampMs('updated_at')
			.default(currentTimestamp)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_analysis_publication_pk',
			columns: [table.organizationId, table.conversationId]
		}),
		foreignKey({
			name: 'conversation_analysis_publication_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		foreignKey({
			name: 'conversation_analysis_publication_active_result_fk',
			columns: [table.organizationId, table.conversationId, table.activeResultId],
			foreignColumns: [
				analysisResults.organizationId,
				analysisResults.conversationId,
				analysisResults.id
			]
		}).onDelete('restrict'),
		check('conversation_analysis_publication_revision_check', sql`${table.revision} >= 0`)
	]
);

export const conversationReportPublications = pgTable(
	'conversation_report_publication',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		reportId: text('report_id').notNull(),
		activeResultId: text('active_result_id').notNull(),
		activeConfigurationRevision: integer('active_configuration_revision').notNull(),
		revision: integer('revision').notNull(),
		publishedAt: timestampMs('published_at').notNull(),
		updatedAt: timestampMs('updated_at')
			.default(currentTimestamp)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_report_publication_pk',
			columns: [table.organizationId, table.conversationId, table.reportId]
		}),
		foreignKey({
			name: 'conversation_report_publication_report_fk',
			columns: [table.organizationId, table.conversationId, table.reportId],
			foreignColumns: [
				conversationReports.organizationId,
				conversationReports.conversationId,
				conversationReports.id
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'conversation_report_publication_active_result_fk',
			columns: [table.organizationId, table.conversationId, table.activeResultId],
			foreignColumns: [
				analysisResults.organizationId,
				analysisResults.conversationId,
				analysisResults.id
			]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_report_publication_active_revision_fk',
			columns: [
				table.organizationId,
				table.conversationId,
				table.reportId,
				table.activeConfigurationRevision
			],
			foreignColumns: [
				conversationReportRevisions.organizationId,
				conversationReportRevisions.conversationId,
				conversationReportRevisions.reportId,
				conversationReportRevisions.revision
			]
		}).onDelete('restrict'),
		check(
			'conversation_report_publication_active_configuration_revision_check',
			sql`${table.activeConfigurationRevision} > 0`
		),
		check('conversation_report_publication_revision_check', sql`${table.revision} >= 0`)
	]
);

export const clusterResultClusters = pgTable(
	'cluster_result_cluster',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		resultId: text('result_id').notNull(),
		clusterId: text('cluster_id').notNull(),
		label: text('label').notNull(),
		summary: text('summary'),
		participantCount: integer('participant_count').notNull(),
		centerX: real('center_x').notNull(),
		centerY: real('center_y').notNull()
	},
	(table) => [
		primaryKey({
			name: 'cluster_result_cluster_pk',
			columns: [table.organizationId, table.conversationId, table.resultId, table.clusterId]
		}),
		foreignKey({
			name: 'cluster_result_cluster_result_fk',
			columns: [table.organizationId, table.conversationId, table.resultId],
			foreignColumns: [
				analysisResults.organizationId,
				analysisResults.conversationId,
				analysisResults.id
			]
		}).onDelete('cascade'),
		check('cluster_result_cluster_participant_count_check', sql`${table.participantCount} >= 0`)
	]
);

export const clusterResultParticipants = pgTable(
	'cluster_result_participant',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		resultId: text('result_id').notNull(),
		participantId: text('participant_id').notNull(),
		clusterId: text('cluster_id').notNull(),
		x: real('x').notNull(),
		y: real('y').notNull()
	},
	(table) => [
		primaryKey({
			name: 'cluster_result_participant_pk',
			columns: [table.organizationId, table.conversationId, table.resultId, table.participantId]
		}),
		index('cluster_result_participant_lookup_idx').on(
			table.organizationId,
			table.participantId,
			table.conversationId,
			table.resultId
		),
		index('cluster_result_participant_cluster_scan_idx').on(
			table.organizationId,
			table.conversationId,
			table.resultId,
			table.clusterId,
			table.participantId
		),
		foreignKey({
			name: 'cluster_result_participant_result_fk',
			columns: [table.organizationId, table.conversationId, table.resultId],
			foreignColumns: [
				analysisResults.organizationId,
				analysisResults.conversationId,
				analysisResults.id
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'cluster_result_participant_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'cluster_result_participant_cluster_fk',
			columns: [table.organizationId, table.conversationId, table.resultId, table.clusterId],
			foreignColumns: [
				clusterResultClusters.organizationId,
				clusterResultClusters.conversationId,
				clusterResultClusters.resultId,
				clusterResultClusters.clusterId
			]
		}).onDelete('cascade')
	]
);

export const clusterResultStatements = pgTable(
	'cluster_result_statement',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		resultId: text('result_id').notNull(),
		statementId: text('statement_id').notNull(),
		meanAgreementPercentage: real('mean_agreement_percentage').notNull(),
		consensusPoints: integer('consensus_points').notNull(),
		polarizationMeasurement: real('polarization_measurement').notNull(),
		consensusRank: integer('consensus_rank').notNull(),
		polarizationRank: integer('polarization_rank').notNull(),
		globalSelectionScore: real('global_selection_score').notNull(),
		globalSelectionRank: integer('global_selection_rank').notNull()
	},
	(table) => [
		primaryKey({
			name: 'cluster_result_statement_pk',
			columns: [table.organizationId, table.conversationId, table.resultId, table.statementId]
		}),
		unique('cluster_result_statement_consensus_rank_uidx').on(
			table.organizationId,
			table.conversationId,
			table.resultId,
			table.consensusRank
		),
		unique('cluster_result_statement_polarization_rank_uidx').on(
			table.organizationId,
			table.conversationId,
			table.resultId,
			table.polarizationRank
		),
		unique('cluster_result_statement_global_selection_rank_uidx').on(
			table.organizationId,
			table.conversationId,
			table.resultId,
			table.globalSelectionRank
		),
		foreignKey({
			name: 'cluster_result_statement_result_fk',
			columns: [table.organizationId, table.conversationId, table.resultId],
			foreignColumns: [
				analysisResults.organizationId,
				analysisResults.conversationId,
				analysisResults.id
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'cluster_result_statement_statement_fk',
			columns: [table.organizationId, table.conversationId, table.statementId],
			foreignColumns: [statements.organizationId, statements.conversationId, statements.id]
		}).onDelete('restrict'),
		check(
			'cluster_result_statement_mean_agreement_percentage_check',
			sql`${table.meanAgreementPercentage} >= 0 and ${table.meanAgreementPercentage} <= 1`
		),
		check('cluster_result_statement_consensus_points_check', sql`${table.consensusPoints} >= 0`),
		check(
			'cluster_result_statement_polarization_measurement_check',
			sql`${table.polarizationMeasurement} >= 0`
		),
		check('cluster_result_statement_consensus_rank_check', sql`${table.consensusRank} > 0`),
		check('cluster_result_statement_polarization_rank_check', sql`${table.polarizationRank} > 0`),
		check(
			'cluster_result_statement_global_selection_rank_check',
			sql`${table.globalSelectionRank} > 0`
		)
	]
);

export const clusterResultClusterStatements = pgTable(
	'cluster_result_cluster_statement',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		resultId: text('result_id').notNull(),
		clusterId: text('cluster_id').notNull(),
		statementId: text('statement_id').notNull(),
		agreementCount: integer('agreement_count').notNull(),
		disagreementCount: integer('disagreement_count').notNull(),
		skipCount: integer('skip_count').notNull(),
		unseenCount: integer('unseen_count').notNull(),
		agreementPercentage: real('agreement_percentage').notNull(),
		clusterDefiningPosCoefficient: real('cluster_defining_pos_coefficient').notNull(),
		clusterDefiningNegCoefficient: real('cluster_defining_neg_coefficient').notNull(),
		clusterDefiningSkipCoefficient: real('cluster_defining_skip_coefficient').notNull(),
		selectionScore: real('selection_score').notNull(),
		selectionRank: integer('selection_rank').notNull()
	},
	(table) => [
		primaryKey({
			name: 'cluster_result_cluster_statement_pk',
			columns: [
				table.organizationId,
				table.conversationId,
				table.resultId,
				table.clusterId,
				table.statementId
			]
		}),
		unique('cluster_result_cluster_statement_selection_rank_uidx').on(
			table.organizationId,
			table.conversationId,
			table.resultId,
			table.clusterId,
			table.selectionRank
		),
		index('cluster_result_cluster_statement_next_idx').on(
			table.organizationId,
			table.conversationId,
			table.resultId,
			table.clusterId,
			table.selectionRank,
			table.statementId
		),
		foreignKey({
			name: 'cluster_result_cluster_statement_cluster_fk',
			columns: [table.organizationId, table.conversationId, table.resultId, table.clusterId],
			foreignColumns: [
				clusterResultClusters.organizationId,
				clusterResultClusters.conversationId,
				clusterResultClusters.resultId,
				clusterResultClusters.clusterId
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'cluster_result_cluster_statement_statement_fk',
			columns: [table.organizationId, table.conversationId, table.statementId],
			foreignColumns: [statements.organizationId, statements.conversationId, statements.id]
		}).onDelete('restrict'),
		check(
			'cluster_result_cluster_statement_vote_counts_check',
			sql`${table.agreementCount} >= 0 and ${table.disagreementCount} >= 0 and ${table.skipCount} >= 0 and ${table.unseenCount} >= 0`
		),
		check(
			'cluster_result_cluster_statement_agreement_percentage_check',
			sql`${table.agreementPercentage} >= 0 and ${table.agreementPercentage} <= 1`
		),
		check('cluster_result_cluster_statement_selection_rank_check', sql`${table.selectionRank} > 0`)
	]
);
