import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { conversations } from './conversations.schema';
import { organizationState } from './tenancy.schema';

export const conversationAccessGrants = sqliteTable(
	'conversation_access_grant',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		conversationId: text('conversation_id')
			.notNull()
			.references(() => conversations.id, { onDelete: 'restrict' }),
		memberId: text('member_id').notNull(),
		accessLevel: text('access_level').$type<'viewer' | 'moderator'>().default('viewer').notNull(),
		grantedByUserId: text('granted_by_user_id').notNull(),
		grantedAt: integer('granted_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		revokedByUserId: text('revoked_by_user_id'),
		revokedAt: integer('revoked_at', { mode: 'timestamp_ms' })
	},
	(table) => [
		uniqueIndex('conversation_access_grant_member_uidx').on(
			table.organizationId,
			table.conversationId,
			table.memberId
		),
		index('conversation_access_grant_member_active_idx').on(
			table.organizationId,
			table.memberId,
			table.revokedAt,
			table.conversationId
		),
		index('conversation_access_grant_conversation_active_idx').on(
			table.organizationId,
			table.conversationId,
			table.revokedAt,
			table.memberId
		),
		check(
			'conversation_access_grant_access_level_check',
			sql`${table.accessLevel} in ('viewer', 'moderator')`
		),
		check(
			'conversation_access_grant_revocation_check',
			sql`(${table.revokedAt} is null and ${table.revokedByUserId} is null) or (${table.revokedAt} is not null and ${table.revokedByUserId} is not null)`
		)
	]
);
