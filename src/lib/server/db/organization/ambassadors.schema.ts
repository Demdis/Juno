import type { LocalizedAmbassadorScoreboardText } from '$lib/ambassador-scoreboard';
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
	unique
} from 'drizzle-orm/pg-core';
import { conversations } from './conversations.schema';
import { organizationSources } from './sources.schema';
import { organizationState } from './tenancy.schema';

export const conversationAmbassadorInvitations = pgTable(
	'conversation_ambassador_invitation',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		conversationId: text('conversation_id').notNull(),
		tokenHash: text('token_hash').notNull(),
		createdByMemberId: text('created_by_member_id').notNull(),
		status: text('status', { enum: ['active', 'revoked'] })
			.default('active')
			.notNull(),
		expiresAt: timestampMs('expires_at').notNull(),
		revokedAt: timestampMs('revoked_at'),
		revokedByMemberId: text('revoked_by_member_id'),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		unique('conversation_ambassador_invitation_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('conversation_ambassador_invitation_token_hash_uidx').on(table.tokenHash),
		index('conversation_ambassador_invitation_conversation_idx').on(
			table.organizationId,
			table.conversationId,
			table.createdAt,
			table.id
		),
		foreignKey({
			name: 'conversation_ambassador_invitation_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		check(
			'conversation_ambassador_invitation_token_hash_check',
			sql`length(${table.tokenHash}) = 64 and ${table.tokenHash} ~ '^[0-9a-f]+$'`
		),
		check(
			'conversation_ambassador_invitation_status_check',
			sql`${table.status} in ('active', 'revoked')`
		),
		check(
			'conversation_ambassador_invitation_revocation_check',
			sql`(
				(${table.status} = 'active' and ${table.revokedAt} is null and ${table.revokedByMemberId} is null)
				or (
					${table.status} = 'revoked'
					and ${table.revokedAt} is not null
					and ${table.revokedByMemberId} is not null
				)
			)`
		)
	]
);

export const conversationAmbassadorInvitationAcceptances = pgTable(
	'conversation_ambassador_invitation_acceptance',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		invitationId: text('invitation_id').notNull(),
		memberId: text('member_id').notNull(),
		acceptedAt: timestampMs('accepted_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		unique('conversation_ambassador_invitation_acceptance_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('conversation_ambassador_invitation_acceptance_member_uidx').on(
			table.organizationId,
			table.conversationId,
			table.memberId
		),
		index('conversation_ambassador_invitation_acceptance_invitation_idx').on(
			table.organizationId,
			table.conversationId,
			table.invitationId,
			table.acceptedAt
		),
		foreignKey({
			name: 'conversation_ambassador_invitation_acceptance_invitation_fk',
			columns: [table.organizationId, table.conversationId, table.invitationId],
			foreignColumns: [
				conversationAmbassadorInvitations.organizationId,
				conversationAmbassadorInvitations.conversationId,
				conversationAmbassadorInvitations.id
			]
		}).onDelete('restrict')
	]
);

export const conversationAmbassadorAssignments = pgTable(
	'conversation_ambassador_assignment',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		conversationId: text('conversation_id').notNull(),
		memberId: text('member_id').notNull(),
		sourceId: text('source_id').notNull(),
		invitationId: text('invitation_id').notNull(),
		invitedByMemberId: text('invited_by_member_id').notNull(),
		status: text('status', { enum: ['active', 'revoked'] })
			.default('active')
			.notNull(),
		acceptedAt: timestampMs('accepted_at').default(timestampMsDefault).notNull(),
		revokedAt: timestampMs('revoked_at'),
		revokedByMemberId: text('revoked_by_member_id'),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		unique('conversation_ambassador_assignment_tenant_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('conversation_ambassador_assignment_member_uidx').on(
			table.organizationId,
			table.conversationId,
			table.memberId
		),
		index('conversation_ambassador_assignment_member_status_idx').on(
			table.organizationId,
			table.memberId,
			table.status,
			table.conversationId
		),
		index('conversation_ambassador_assignment_conversation_status_idx').on(
			table.organizationId,
			table.conversationId,
			table.status,
			table.memberId
		),
		foreignKey({
			name: 'conversation_ambassador_assignment_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_ambassador_assignment_source_fk',
			columns: [table.organizationId, table.sourceId],
			foreignColumns: [organizationSources.organizationId, organizationSources.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_ambassador_assignment_invitation_fk',
			columns: [table.organizationId, table.conversationId, table.invitationId],
			foreignColumns: [
				conversationAmbassadorInvitations.organizationId,
				conversationAmbassadorInvitations.conversationId,
				conversationAmbassadorInvitations.id
			]
		}).onDelete('restrict'),
		check(
			'conversation_ambassador_assignment_status_check',
			sql`${table.status} in ('active', 'revoked')`
		),
		check(
			'conversation_ambassador_assignment_revocation_check',
			sql`(
				(${table.status} = 'active' and ${table.revokedAt} is null and ${table.revokedByMemberId} is null)
				or (
					${table.status} = 'revoked'
					and ${table.revokedAt} is not null
					and ${table.revokedByMemberId} is not null
				)
			)`
		)
	]
);

export const organizationMemberAmbassadorSources = pgTable(
	'organization_member_ambassador_source',
	{
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		memberId: text('member_id').notNull(),
		sourceId: text('source_id').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		primaryKey({
			name: 'organization_member_ambassador_source_pk',
			columns: [table.organizationId, table.memberId]
		}),
		unique('organization_member_ambassador_source_source_uidx').on(
			table.organizationId,
			table.sourceId
		),
		foreignKey({
			name: 'organization_member_ambassador_source_source_fk',
			columns: [table.organizationId, table.sourceId],
			foreignColumns: [organizationSources.organizationId, organizationSources.id]
		}).onDelete('restrict')
	]
);

export const conversationAmbassadorScoreboards = pgTable(
	'conversation_ambassador_scoreboard',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		conversationId: text('conversation_id').notNull(),
		highlightedCount: integer('highlighted_count').default(3).notNull(),
		content: jsonb('content')
			.$type<LocalizedAmbassadorScoreboardText>()
			.default(sql`'{}'::jsonb`)
			.notNull(),
		createdByUserId: text('created_by_user_id').notNull(),
		updatedByUserId: text('updated_by_user_id').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		// One scoreboard per conversation for now; its own id leaves room for multi-conversation boards.
		unique('conversation_ambassador_scoreboard_conversation_uidx').on(
			table.organizationId,
			table.conversationId
		),
		foreignKey({
			name: 'conversation_ambassador_scoreboard_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		check(
			'conversation_ambassador_scoreboard_highlighted_count_check',
			sql`${table.highlightedCount} between 0 and 100`
		),
		check(
			'conversation_ambassador_scoreboard_content_check',
			sql`jsonb_typeof(${table.content}) = 'object'`
		)
	]
);
