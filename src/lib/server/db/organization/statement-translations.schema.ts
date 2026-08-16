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
import { statements } from './conversations.schema';

export const statementTranslations = sqliteTable(
	'statement_translation',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		statementId: text('statement_id').notNull(),
		language: text('language').notNull(),
		label: text('label').notNull(),
		body: text('body').notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [
		uniqueIndex('statement_translation_statement_language_uidx').on(
			table.organizationId,
			table.conversationId,
			table.statementId,
			table.language
		),
		index('statement_translation_conversation_language_idx').on(
			table.organizationId,
			table.conversationId,
			table.language
		),
		foreignKey({
			name: 'statement_translation_statement_fk',
			columns: [table.organizationId, table.conversationId, table.statementId],
			foreignColumns: [statements.organizationId, statements.conversationId, statements.id]
		}).onDelete('restrict'),
		check('statement_translation_language_check', sql`length(${table.language}) between 2 and 35`),
		check('statement_translation_label_check', sql`length(${table.label}) between 1 and 100`),
		check('statement_translation_body_check', sql`length(${table.body}) > 0`)
	]
);
