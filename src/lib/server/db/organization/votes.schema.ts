import { sql } from 'drizzle-orm';
import {
	check,
	foreignKey,
	index,
	integer,
	sqliteTable,
	text,
	uniqueIndex
} from 'drizzle-orm/sqlite-core';
import { conversations, statements } from './conversations.schema';
import { participantMerges, participants } from './participants.schema';

export const votes = sqliteTable(
	'vote',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id').notNull(),
		statementId: text('statement_id').notNull(),
		value: text('value', { enum: ['agree', 'disagree', 'skip'] }).notNull(),
		voteVersion: integer('vote_version').notNull(),
		idempotencyKey: text('idempotency_key').notNull(),
		castAt: integer('cast_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [
		uniqueIndex('vote_organization_conversation_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		uniqueIndex('vote_participant_statement_uidx').on(
			table.organizationId,
			table.conversationId,
			table.participantId,
			table.statementId
		),
		uniqueIndex('vote_conversation_version_uidx').on(
			table.organizationId,
			table.conversationId,
			table.voteVersion
		),
		uniqueIndex('vote_conversation_idempotency_uidx').on(
			table.organizationId,
			table.conversationId,
			table.idempotencyKey
		),
		index('vote_participant_cast_idx').on(table.organizationId, table.participantId, table.castAt),
		foreignKey({
			name: 'vote_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'vote_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'vote_statement_fk',
			columns: [table.organizationId, table.conversationId, table.statementId],
			foreignColumns: [statements.organizationId, statements.conversationId, statements.id]
		}).onDelete('restrict'),
		check('vote_value_check', sql`${table.value} in ('agree', 'disagree', 'skip')`),
		check('vote_version_check', sql`${table.voteVersion} > 0`)
	]
);

export const voteAbuseIncidents = sqliteTable(
	'vote_abuse_incident',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id').notNull(),
		kind: text('kind', { enum: ['rapid_voting'] }).notNull(),
		detectedAt: integer('detected_at', { mode: 'timestamp_ms' }).notNull(),
		blockedUntil: integer('blocked_until', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [
		uniqueIndex('vote_abuse_incident_organization_id_uidx').on(table.organizationId, table.id),
		index('vote_abuse_incident_active_idx').on(
			table.organizationId,
			table.conversationId,
			table.participantId,
			table.blockedUntil
		),
		foreignKey({
			name: 'vote_abuse_incident_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'vote_abuse_incident_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		check('vote_abuse_incident_kind_check', sql`${table.kind} = 'rapid_voting'`),
		check('vote_abuse_incident_window_check', sql`${table.blockedUntil} > ${table.detectedAt}`)
	]
);

export const voteInvalidations = sqliteTable(
	'vote_invalidation',
	{
		voteId: text('vote_id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		supersededByVoteId: text('superseded_by_vote_id'),
		participantMergeId: text('participant_merge_id'),
		abuseIncidentId: text('abuse_incident_id'),
		reason: text('reason', { enum: ['account_merge', 'rapid_voting'] }).notNull(),
		analysisInputVersion: integer('analysis_input_version').default(0).notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [
		index('vote_invalidation_superseded_by_idx').on(table.supersededByVoteId),
		index('vote_invalidation_abuse_incident_idx').on(table.organizationId, table.abuseIncidentId),
		foreignKey({
			name: 'vote_invalidation_vote_fk',
			columns: [table.organizationId, table.conversationId, table.voteId],
			foreignColumns: [votes.organizationId, votes.conversationId, votes.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'vote_invalidation_superseded_by_vote_fk',
			columns: [table.organizationId, table.conversationId, table.supersededByVoteId],
			foreignColumns: [votes.organizationId, votes.conversationId, votes.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'vote_invalidation_participant_merge_fk',
			columns: [table.organizationId, table.participantMergeId],
			foreignColumns: [participantMerges.organizationId, participantMerges.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'vote_invalidation_abuse_incident_fk',
			columns: [table.organizationId, table.abuseIncidentId],
			foreignColumns: [voteAbuseIncidents.organizationId, voteAbuseIncidents.id]
		}).onDelete('restrict'),
		check(
			'vote_invalidation_distinct_votes_check',
			sql`${table.supersededByVoteId} is null or ${table.voteId} <> ${table.supersededByVoteId}`
		),
		check(
			'vote_invalidation_analysis_input_version_check',
			sql`${table.analysisInputVersion} >= 0`
		),
		check(
			'vote_invalidation_reason_check',
			sql`(
				(${table.reason} = 'account_merge'
					and ${table.supersededByVoteId} is not null
					and ${table.participantMergeId} is not null
					and ${table.abuseIncidentId} is null)
				or (${table.reason} = 'rapid_voting'
					and ${table.supersededByVoteId} is null
					and ${table.participantMergeId} is null
					and ${table.abuseIncidentId} is not null)
			)`
		)
	]
);
