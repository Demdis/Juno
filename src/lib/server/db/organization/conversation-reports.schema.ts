import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import {
	check,
	foreignKey,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	unique
} from 'drizzle-orm/pg-core';
import { conversations } from './conversations.schema';

export type ConversationReportVisibility = 'public' | 'private';

export const conversationReports = pgTable(
	'conversation_report',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		locator: text('locator').notNull(),
		visibility: text('visibility')
			.$type<ConversationReportVisibility>()
			.default('public')
			.notNull(),
		internalNote: text('internal_note'),
		configuration: jsonb('configuration')
			.$type<Record<string, unknown>>()
			.default(sql`'{}'::jsonb`)
			.notNull(),
		configurationSchemaVersion: integer('configuration_schema_version').default(1).notNull(),
		createdByUserId: text('created_by_user_id').notNull(),
		updatedByUserId: text('updated_by_user_id').notNull(),
		deletedByUserId: text('deleted_by_user_id'),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull(),
		deletedAt: timestampMs('deleted_at')
	},
	(table) => [
		unique('conversation_report_locator_uidx').on(table.locator),
		index('conversation_report_active_list_idx').on(
			table.organizationId,
			table.conversationId,
			table.deletedAt,
			table.createdAt,
			table.id
		),
		foreignKey({
			name: 'conversation_report_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		check(
			'conversation_report_locator_check',
			sql`${table.locator} ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'`
		),
		check(
			'conversation_report_visibility_check',
			sql`${table.visibility} in ('public', 'private')`
		),
		check(
			'conversation_report_internal_note_check',
			sql`${table.internalNote} is null or char_length(${table.internalNote}) <= 500`
		),
		check(
			'conversation_report_configuration_check',
			sql`jsonb_typeof(${table.configuration}) = 'object'`
		),
		check(
			'conversation_report_configuration_schema_version_check',
			sql`${table.configurationSchemaVersion} >= 1`
		),
		check(
			'conversation_report_deletion_shape_check',
			sql`(${table.deletedAt} is null and ${table.deletedByUserId} is null) or (${table.deletedAt} is not null and ${table.deletedByUserId} is not null)`
		)
	]
);
