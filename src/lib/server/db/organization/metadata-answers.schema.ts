import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import { unique, check, foreignKey, index, jsonb, pgTable, text } from 'drizzle-orm/pg-core';
import { conversationCardSubmissions, conversationFlowCards } from './conversation-flow.schema';
import { conversations } from './conversations.schema';
import { participants } from './participants.schema';

export const metadataAnswers = pgTable(
	'metadata_answer',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id').notNull(),
		flowCardId: text('flow_card_id').notNull(),
		submissionId: text('submission_id').notNull(),
		kind: text('kind', {
			enum: [
				'agreement',
				'single-select',
				'multiple-select',
				'short-text',
				'long-text',
				'email',
				'consent',
				'rating'
			]
		}).notNull(),
		answer: jsonb('answer_json').$type<Record<string, unknown>>().notNull(),
		answeredAt: timestampMs('answered_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		unique('metadata_answer_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('metadata_answer_participant_card_uidx').on(
			table.organizationId,
			table.conversationId,
			table.participantId,
			table.flowCardId
		),
		unique('metadata_answer_submission_uidx').on(
			table.organizationId,
			table.conversationId,
			table.submissionId
		),
		index('metadata_answer_conversation_kind_idx').on(
			table.organizationId,
			table.conversationId,
			table.kind,
			table.answeredAt
		),
		foreignKey({
			name: 'metadata_answer_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'metadata_answer_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'metadata_answer_flow_card_fk',
			columns: [table.organizationId, table.conversationId, table.flowCardId],
			foreignColumns: [
				conversationFlowCards.organizationId,
				conversationFlowCards.conversationId,
				conversationFlowCards.id
			]
		}).onDelete('restrict'),
		foreignKey({
			name: 'metadata_answer_submission_fk',
			columns: [table.organizationId, table.conversationId, table.submissionId],
			foreignColumns: [
				conversationCardSubmissions.organizationId,
				conversationCardSubmissions.conversationId,
				conversationCardSubmissions.id
			]
		}).onDelete('restrict'),
		check(
			'metadata_answer_kind_check',
			sql`${table.kind} in ('agreement', 'single-select', 'multiple-select', 'short-text', 'long-text', 'email', 'consent', 'rating')`
		),
		check('metadata_answer_json_check', sql`jsonb_typeof(${table.answer}) is not null`)
	]
);
