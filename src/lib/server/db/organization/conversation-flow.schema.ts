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
	text
} from 'drizzle-orm/pg-core';
import { conversations } from './conversations.schema';
import { participants } from './participants.schema';
import { organizationSources } from './sources.schema';

export const conversationFlowCards = pgTable(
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
				'sign-in',
				'cluster-result',
				'rating'
			]
		}).notNull(),
		/**
		 * Stable per-conversation display number, independent of statement numbers. Assigned by
		 * the database insert trigger, never reused, and immutable afterwards.
		 */
		number: integer('number')
			.notNull()
			.$defaultFn(() => sql`null`),
		status: text('status', { enum: ['draft', 'active', 'archived'] })
			.default('draft')
			.notNull(),
		position: integer('position'),
		config: jsonb('config').$type<Record<string, unknown>>().notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		unique('conversation_flow_card_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('conversation_flow_card_conversation_number_uidx').on(
			table.organizationId,
			table.conversationId,
			table.number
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
			sql`${table.kind} in ('agreement', 'single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent', 'text', 'sign-in', 'cluster-result', 'rating')`
		),
		check(
			'conversation_flow_card_status_check',
			sql`${table.status} in ('draft', 'active', 'archived')`
		),
		check(
			'conversation_flow_card_position_check',
			sql`${table.position} is null or ${table.position} >= 0`
		),
		check('conversation_flow_card_config_check', sql`jsonb_typeof(${table.config}) is not null`),
		check('conversation_flow_card_number_check', sql`${table.number} >= 1`)
	]
);

export const conversationCardSubmissions = pgTable(
	'conversation_card_submission',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id').notNull(),
		subjectType: text('subject_type', { enum: ['statement', 'flow-card'] }).notNull(),
		subjectId: text('subject_id').notNull(),
		answerFingerprint: text('answer_fingerprint').notNull(),
		sourceId: text('source_id'),
		channel: text('channel'),
		submittedAt: timestampMs('submitted_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		unique('conversation_card_submission_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('conversation_card_submission_subject_uidx').on(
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
		index('conversation_card_submission_source_idx').on(
			table.organizationId,
			table.conversationId,
			table.sourceId,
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
		foreignKey({
			name: 'conversation_card_submission_source_fk',
			columns: [table.organizationId, table.sourceId],
			foreignColumns: [organizationSources.organizationId, organizationSources.id]
		}).onDelete('restrict'),
		check(
			'conversation_card_submission_subject_type_check',
			sql`${table.subjectType} in ('statement', 'flow-card')`
		),
		check(
			'conversation_card_submission_channel_check',
			sql`${table.channel} is null or (
				length(${table.channel}) between 1 and 200 and ${table.channel} = btrim(${table.channel})
			)`
		)
	]
);
