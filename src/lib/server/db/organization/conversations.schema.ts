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
import { organizationState } from './tenancy.schema';

export const conversations = sqliteTable(
	'conversation',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		slug: text('slug').notNull(),
		title: text('title').notNull(),
		description: text('description'),
		accessMode: text('access_mode', {
			enum: ['public_listed', 'public_unlisted', 'private']
		})
			.default('public_unlisted')
			.notNull(),
		authenticationRequired: integer('authentication_required', { mode: 'boolean' })
			.default(false)
			.notNull(),
		status: text('status', { enum: ['draft', 'open', 'closed', 'archived'] })
			.default('draft')
			.notNull(),
		defaultLanguage: text('default_language').default('en').notNull(),
		initialVoteTarget: integer('initial_vote_target').default(8).notNull(),
		voteVersion: integer('vote_version').default(0).notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		uniqueIndex('conversation_organization_id_uidx').on(table.organizationId, table.id),
		uniqueIndex('conversation_organization_slug_uidx').on(table.organizationId, table.slug),
		index('conversation_organization_status_idx').on(table.organizationId, table.status),
		index('conversation_public_directory_idx').on(
			table.accessMode,
			table.status,
			table.organizationId
		),
		check(
			'conversation_access_mode_check',
			sql`${table.accessMode} in ('public_listed', 'public_unlisted', 'private')`
		),
		check(
			'conversation_status_check',
			sql`${table.status} in ('draft', 'open', 'closed', 'archived')`
		),
		check('conversation_initial_vote_target_check', sql`${table.initialVoteTarget} >= 0`),
		check('conversation_vote_version_check', sql`${table.voteVersion} >= 0`)
	]
);

export const statements = sqliteTable(
	'statement',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		body: text('body').notNull(),
		status: text('status', { enum: ['draft', 'published', 'rejected', 'archived'] })
			.default('draft')
			.notNull(),
		position: integer('position'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		uniqueIndex('statement_organization_conversation_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		index('statement_conversation_status_position_idx').on(
			table.organizationId,
			table.conversationId,
			table.status,
			table.position
		),
		foreignKey({
			name: 'statement_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		check(
			'statement_status_check',
			sql`${table.status} in ('draft', 'published', 'rejected', 'archived')`
		),
		check('statement_position_check', sql`${table.position} >= 0`)
	]
);
