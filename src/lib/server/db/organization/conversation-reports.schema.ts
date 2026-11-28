import type { ConversationReportConfigurationV1 } from '$lib/server/conversation-report-configuration';
import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import {
	check,
	foreignKey,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
	unique,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import { conversationAmbassadorAssignments } from './ambassadors.schema';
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
		// Legacy private notes are retained, never promoted to a report name.
		internalNote: text('internal_note'),
		name: text('name'),
		outputCardIds: jsonb('output_card_ids')
			.$type<string[]>()
			.default(sql`'[]'::jsonb`)
			.notNull(),
		configuration: jsonb('configuration')
			.$type<ConversationReportConfigurationV1>()
			.default(sql`'{}'::jsonb`)
			.notNull(),
		configurationSchemaVersion: integer('configuration_schema_version').default(1).notNull(),
		configurationRevision: integer('configuration_revision').default(1).notNull(),
		// Set only for an ambassador's own-source report; its source is fixed by the assignment.
		ambassadorAssignmentId: text('ambassador_assignment_id'),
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
		unique('conversation_report_tenant_conversation_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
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
		uniqueIndex('conversation_report_ambassador_assignment_uidx')
			.on(table.organizationId, table.conversationId, table.ambassadorAssignmentId)
			.where(sql`${table.ambassadorAssignmentId} is not null and ${table.deletedAt} is null`),
		foreignKey({
			name: 'conversation_report_ambassador_assignment_fk',
			columns: [table.organizationId, table.conversationId, table.ambassadorAssignmentId],
			foreignColumns: [
				conversationAmbassadorAssignments.organizationId,
				conversationAmbassadorAssignments.conversationId,
				conversationAmbassadorAssignments.id
			]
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
			'conversation_report_name_check',
			sql`${table.name} is null or char_length(${table.name}) <= 200`
		),
		check(
			'conversation_report_output_card_ids_check',
			sql`jsonb_typeof(${table.outputCardIds}) = 'array'`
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
			'conversation_report_configuration_revision_check',
			sql`${table.configurationRevision} > 0`
		),
		check(
			'conversation_report_deletion_shape_check',
			sql`(${table.deletedAt} is null and ${table.deletedByUserId} is null) or (${table.deletedAt} is not null and ${table.deletedByUserId} is not null)`
		)
	]
);

export const conversationReportRevisions = pgTable(
	'conversation_report_revision',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		reportId: text('report_id').notNull(),
		revision: integer('revision').notNull(),
		schemaVersion: integer('schema_version').notNull(),
		configuration: jsonb('configuration').$type<ConversationReportConfigurationV1>().notNull(),
		sha256: text('sha256').notNull(),
		createdByUserId: text('created_by_user_id').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_report_revision_pk',
			columns: [table.organizationId, table.conversationId, table.reportId, table.revision]
		}),
		foreignKey({
			name: 'conversation_report_revision_report_fk',
			columns: [table.organizationId, table.conversationId, table.reportId],
			foreignColumns: [
				conversationReports.organizationId,
				conversationReports.conversationId,
				conversationReports.id
			]
		}).onDelete('restrict'),
		check('conversation_report_revision_revision_check', sql`${table.revision} > 0`),
		check('conversation_report_revision_schema_version_check', sql`${table.schemaVersion} >= 1`),
		check(
			'conversation_report_revision_configuration_check',
			sql`jsonb_typeof(${table.configuration}) = 'object'`
		),
		check(
			'conversation_report_revision_sha256_check',
			sql`length(${table.sha256}) = 64 and ${table.sha256} !~ '[^0-9a-f]'`
		)
	]
);
