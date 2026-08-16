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
import { conversations } from './conversations.schema';
import { participants } from './participants.schema';

export const conversationFlowCards = sqliteTable(
	'conversation_flow_card',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		kind: text('kind', {
			enum: [
				'agreement',
				'single-select',
				'multiple-select',
				'short-text',
				'long-text',
				'email',
				'consent',
				'text',
				'cluster-result'
			]
		}).notNull(),
		status: text('status', { enum: ['draft', 'active', 'archived'] })
			.default('draft')
			.notNull(),
		position: integer('position'),
		config: text('config', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		uniqueIndex('conversation_flow_card_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		index('conversation_flow_card_selection_idx').on(
			table.organizationId,
			table.conversationId,
			table.status,
			table.position,
			table.createdAt,
			table.id
		),
		foreignKey({
			name: 'conversation_flow_card_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		check(
			'conversation_flow_card_kind_check',
			sql`${table.kind} in ('agreement', 'single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent', 'text', 'cluster-result')`
		),
		check(
			'conversation_flow_card_status_check',
			sql`${table.status} in ('draft', 'active', 'archived')`
		),
		check(
			'conversation_flow_card_position_check',
			sql`${table.position} is null or ${table.position} >= 0`
		),
		check('conversation_flow_card_config_check', sql`json_valid(${table.config})`)
	]
);

export const conversationCardSubmissions = sqliteTable(
	'conversation_card_submission',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id').notNull(),
		subjectType: text('subject_type', { enum: ['statement', 'flow-card'] }).notNull(),
		subjectId: text('subject_id').notNull(),
		answerFingerprint: text('answer_fingerprint').notNull(),
		submittedAt: integer('submitted_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [
		uniqueIndex('conversation_card_submission_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		uniqueIndex('conversation_card_submission_subject_uidx').on(
			table.organizationId,
			table.conversationId,
			table.participantId,
			table.subjectType,
			table.subjectId
		),
		index('conversation_card_submission_rate_idx').on(
			table.organizationId,
			table.participantId,
			table.submittedAt
		),
		foreignKey({
			name: 'conversation_card_submission_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_card_submission_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		check(
			'conversation_card_submission_subject_type_check',
			sql`${table.subjectType} in ('statement', 'flow-card')`
		)
	]
);
