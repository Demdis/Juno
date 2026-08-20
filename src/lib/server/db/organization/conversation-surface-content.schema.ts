import { sql } from 'drizzle-orm';
import { unique, check, foreignKey, index, pgTable, text } from 'drizzle-orm/pg-core';
import { conversations } from './conversations.schema';

export const conversationSurfaceContent = pgTable(
	'conversation_surface_content',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		surface: text('surface', { enum: ['voting', 'report'] }).notNull(),
		language: text('language').notNull(),
		headerMarkdown: text('header_markdown'),
		footerMarkdown: text('footer_markdown')
	},
	(table) => [
		unique('conversation_surface_content_scope_uidx').on(
			table.organizationId,
			table.conversationId,
			table.surface,
			table.language
		),
		index('conversation_surface_content_lookup_idx').on(
			table.organizationId,
			table.conversationId,
			table.surface
		),
		foreignKey({
			name: 'conversation_surface_content_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		check(
			'conversation_surface_content_surface_check',
			sql`${table.surface} in ('voting', 'report')`
		),
		check(
			'conversation_surface_content_language_check',
			sql`length(${table.language}) between 2 and 35`
		),
		check(
			'conversation_surface_content_value_check',
			sql`${table.headerMarkdown} is not null or ${table.footerMarkdown} is not null`
		)
	]
);
