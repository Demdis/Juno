import { timestampMs } from '../columns';
import { check, foreignKey, index, jsonb, pgTable, real, text, unique } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { conversations, statements } from './conversations.schema';
import { organizationState } from './tenancy.schema';

/**
 * Latest AI moderation assessment per statement. Advisory only — the human
 * moderator's decision in `statement.status` always wins. Reasons are a plain
 * string array so new provider categories need no migration. A `failed` row
 * records a single unsuccessful provider attempt (kept visible in review UI
 * instead of retrying); its verdict is null and its `error` carries the cause.
 */
export const statementModerationAssessments = pgTable(
	'statement_moderation_assessment',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		conversationId: text('conversation_id').notNull(),
		statementId: text('statement_id').notNull(),
		status: text('status', { enum: ['complete', 'failed'] })
			.notNull()
			.default('complete'),
		verdict: text('verdict', { enum: ['ok', 'needs-review', 'flagged'] }),
		reasons: jsonb('reasons').$type<string[]>().notNull().default([]),
		error: text('error'),
		confidence: real('confidence'),
		model: text('model').notNull().default('unknown'),
		assessedAt: timestampMs('assessed_at').notNull()
	},
	(table) => [
		unique('statement_moderation_assessment_statement_uidx').on(
			table.organizationId,
			table.conversationId,
			table.statementId
		),
		index('statement_moderation_assessment_conversation_verdict_idx').on(
			table.organizationId,
			table.conversationId,
			table.verdict
		),
		foreignKey({
			name: 'statement_moderation_assessment_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		foreignKey({
			name: 'statement_moderation_assessment_statement_fk',
			columns: [table.organizationId, table.conversationId, table.statementId],
			foreignColumns: [statements.organizationId, statements.conversationId, statements.id]
		}).onDelete('cascade'),
		check(
			'statement_moderation_assessment_status_check',
			sql`${table.status} in ('complete', 'failed')`
		),
		check(
			'statement_moderation_assessment_verdict_check',
			sql`${table.verdict} is null or ${table.verdict} in ('ok', 'needs-review', 'flagged')`
		),
		check(
			'statement_moderation_assessment_state_check',
			sql`(${table.status} = 'complete' and ${table.verdict} is not null and ${table.error} is null) or (${table.status} = 'failed' and ${table.verdict} is null and ${table.error} is not null)`
		),
		check(
			'statement_moderation_assessment_reasons_json_check',
			sql`jsonb_typeof(${table.reasons}) = 'array'`
		),
		check(
			'statement_moderation_assessment_confidence_check',
			sql`${table.confidence} is null or (${table.confidence} >= 0 and ${table.confidence} <= 1)`
		)
	]
);
