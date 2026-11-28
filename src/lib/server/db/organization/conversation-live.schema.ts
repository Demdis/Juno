import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import {
	unique,
	check,
	foreignKey,
	index,
	integer,
	pgTable,
	primaryKey,
	text
} from 'drizzle-orm/pg-core';
import { conversations } from './conversations.schema';
import { participants } from './participants.schema';

export const conversationParticipantActivity = pgTable(
	'conversation_participant_activity',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id').notNull(),
		lastVotedAt: timestampMs('last_voted_at').notNull(),
		expiresAt: timestampMs('expires_at').notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_participant_activity_pk',
			columns: [table.organizationId, table.conversationId, table.participantId]
		}),
		index('conversation_participant_activity_expiry_idx').on(
			table.organizationId,
			table.conversationId,
			table.expiresAt
		),
		foreignKey({
			name: 'conversation_participant_activity_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		foreignKey({
			name: 'conversation_participant_activity_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('cascade'),
		check(
			'conversation_participant_activity_expiry_check',
			sql`${table.expiresAt} > ${table.lastVotedAt}`
		)
	]
);

export const conversationClusterStates = pgTable(
	'conversation_cluster_state',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		status: text('status', { enum: ['unavailable', 'processing', 'ready', 'failed'] })
			.default('unavailable')
			.notNull(),
		revision: integer('revision').default(0).notNull(),
		targetVoteVersion: integer('target_vote_version'),
		publishedVoteVersion: integer('published_vote_version'),
		startedAt: timestampMs('started_at'),
		completedAt: timestampMs('completed_at'),
		errorMessage: text('error_message'),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_cluster_state_pk',
			columns: [table.organizationId, table.conversationId]
		}),
		foreignKey({
			name: 'conversation_cluster_state_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		check(
			'conversation_cluster_state_status_check',
			sql`${table.status} in ('unavailable', 'processing', 'ready', 'failed')`
		),
		check('conversation_cluster_state_revision_check', sql`${table.revision} >= 0`),
		check(
			'conversation_cluster_state_target_version_check',
			sql`${table.targetVoteVersion} is null or ${table.targetVoteVersion} >= 0`
		),
		check(
			'conversation_cluster_state_published_version_check',
			sql`${table.publishedVoteVersion} is null or ${table.publishedVoteVersion} >= 0`
		)
	]
);

export const participantClusterAssignments = pgTable(
	'participant_cluster_assignment',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id').notNull(),
		voteVersion: integer('vote_version').notNull(),
		clusterId: text('cluster_id').notNull(),
		clusterLabel: text('cluster_label').notNull(),
		clusterSummary: text('cluster_summary'),
		participantCount: integer('participant_count'),
		generatedAt: timestampMs('generated_at').notNull()
	},
	(table) => [
		unique('participant_cluster_assignment_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('participant_cluster_assignment_participant_uidx').on(
			table.organizationId,
			table.conversationId,
			table.participantId
		),
		index('participant_cluster_assignment_cluster_idx').on(
			table.organizationId,
			table.conversationId,
			table.clusterId
		),
		foreignKey({
			name: 'participant_cluster_assignment_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		foreignKey({
			name: 'participant_cluster_assignment_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('cascade'),
		check('participant_cluster_assignment_vote_version_check', sql`${table.voteVersion} >= 0`),
		check(
			'participant_cluster_assignment_count_check',
			sql`${table.participantCount} is null or ${table.participantCount} >= 0`
		)
	]
);
