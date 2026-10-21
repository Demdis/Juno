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
import { participants } from './participants.schema';
import { organizationSources } from './sources.schema';
import { organizationState } from './tenancy.schema';

export type ConversationEmbedOriginRules = string[];

export const conversationEmbedPolicies = pgTable(
	'conversation_embed_policy',
	{
		organizationId: text('organization_id')
			.primaryKey()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		mode: text('mode', { enum: ['disabled', 'allowlist', 'anywhere'] })
			.default('disabled')
			.notNull(),
		originRules: jsonb('origin_rules')
			.$type<ConversationEmbedOriginRules>()
			.default(sql`'[]'::jsonb`)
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
		check(
			'conversation_embed_policy_mode_check',
			sql`${table.mode} in ('disabled', 'allowlist', 'anywhere')`
		),
		check(
			'conversation_embed_policy_origin_rules_json_check',
			sql`jsonb_typeof(${table.originRules}) = 'array'`
		)
	]
);

export const conversationEmbedHosts = pgTable(
	'conversation_embed_host',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		name: text('name').notNull(),
		status: text('status', { enum: ['active', 'disabled'] })
			.default('active')
			.notNull(),
		identityMode: text('identity_mode', { enum: ['juno_anonymous', 'host_provided'] }).notNull(),
		createdByUserId: text('created_by_user_id').notNull(),
		updatedByUserId: text('updated_by_user_id').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		unique('conversation_embed_host_organization_id_uidx').on(table.organizationId, table.id),
		unique('conversation_embed_host_organization_name_uidx').on(table.organizationId, table.name),
		index('conversation_embed_host_organization_status_idx').on(
			table.organizationId,
			table.status,
			table.id
		),
		check('conversation_embed_host_status_check', sql`${table.status} in ('active', 'disabled')`),
		check(
			'conversation_embed_host_identity_mode_check',
			sql`${table.identityMode} in ('juno_anonymous', 'host_provided')`
		),
		check(
			'conversation_embed_host_name_check',
			sql`length(${table.name}) between 1 and 200 and ${table.name} = btrim(${table.name})`
		)
	]
);

export const conversationEmbedHostOrigins = pgTable(
	'conversation_embed_host_origin',
	{
		organizationId: text('organization_id').notNull(),
		hostId: text('host_id').notNull(),
		origin: text('origin').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_embed_host_origin_pk',
			columns: [table.organizationId, table.hostId, table.origin]
		}),
		unique('conversation_embed_host_origin_organization_origin_uidx').on(
			table.organizationId,
			table.origin
		),
		foreignKey({
			name: 'conversation_embed_host_origin_host_fk',
			columns: [table.organizationId, table.hostId],
			foreignColumns: [conversationEmbedHosts.organizationId, conversationEmbedHosts.id]
		}).onDelete('restrict'),
		check(
			'conversation_embed_host_origin_exact_check',
			sql`length(${table.origin}) between 1 and 2048 and ${table.origin} = btrim(${table.origin})`
		)
	]
);

export type ConversationEmbedPlacementOriginRules = string[];

export const conversationEmbedPlacements = pgTable(
	'conversation_embed_placement',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		conversationId: text('conversation_id').notNull(),
		authorizationMode: text('authorization_mode', { enum: ['legacy', 'conversation'] })
			.default('legacy')
			.notNull(),
		hostId: text('host_id'),
		name: text('name').notNull(),
		locator: text('locator').notNull(),
		status: text('status', { enum: ['active', 'disabled'] })
			.default('active')
			.notNull(),
		originRules: jsonb('origin_rules').$type<ConversationEmbedPlacementOriginRules>(),
		sourceId: text('source_id'),
		channel: text('channel'),
		securityGeneration: integer('security_generation').default(1).notNull(),
		createdByUserId: text('created_by_user_id').notNull(),
		updatedByUserId: text('updated_by_user_id').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull(),
		disabledAt: timestampMs('disabled_at')
	},
	(table) => [
		unique('conversation_embed_placement_organization_id_uidx').on(table.organizationId, table.id),
		unique('conversation_embed_placement_locator_uidx').on(table.locator),
		index('conversation_embed_placement_conversation_status_idx').on(
			table.organizationId,
			table.conversationId,
			table.status,
			table.id
		),
		index('conversation_embed_placement_host_status_idx').on(
			table.organizationId,
			table.hostId,
			table.status,
			table.id
		),
		foreignKey({
			name: 'conversation_embed_placement_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_embed_placement_host_fk',
			columns: [table.organizationId, table.hostId],
			foreignColumns: [conversationEmbedHosts.organizationId, conversationEmbedHosts.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_embed_placement_source_fk',
			columns: [table.organizationId, table.sourceId],
			foreignColumns: [organizationSources.organizationId, organizationSources.id]
		}).onDelete('restrict'),
		check(
			'conversation_embed_placement_status_check',
			sql`${table.status} in ('active', 'disabled')`
		),
		check(
			'conversation_embed_placement_name_check',
			sql`length(${table.name}) <= 200 and ${table.name} = btrim(${table.name})`
		),
		check(
			'conversation_embed_placement_authorization_mode_check',
			sql`${table.authorizationMode} in ('legacy', 'conversation')`
		),
		check(
			'conversation_embed_placement_conversation_authorization_check',
			sql`${table.authorizationMode} <> 'conversation' or (${table.sourceId} is not null and ${table.hostId} is null and ${table.originRules} is not null and jsonb_array_length(${table.originRules}) > 0)`
		),
		check(
			'conversation_embed_placement_locator_check',
			sql`length(${table.locator}) between 16 and 200 and ${table.locator} = btrim(${table.locator})`
		),
		check(
			'conversation_embed_placement_origin_rules_json_check',
			sql`${table.originRules} is null or jsonb_typeof(${table.originRules}) = 'array'`
		),
		check(
			'conversation_embed_placement_channel_check',
			sql`${table.channel} is null or (length(${table.channel}) between 1 and 200 and ${table.channel} = btrim(${table.channel}))`
		),
		check(
			'conversation_embed_placement_security_generation_check',
			sql`${table.securityGeneration} > 0`
		),
		check(
			'conversation_embed_placement_disabled_at_check',
			sql`(${table.status} = 'active' and ${table.disabledAt} is null) or (${table.status} = 'disabled' and ${table.disabledAt} is not null)`
		)
	]
);

export const conversationEmbedResumeCredentials = pgTable(
	'conversation_embed_resume_credential',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		placementId: text('placement_id').notNull(),
		participantId: text('participant_id').notNull(),
		origin: text('origin').notNull(),
		credentialHash: text('credential_hash').notNull(),
		securityGeneration: integer('security_generation').notNull(),
		expiresAt: timestampMs('expires_at').notNull(),
		revokedAt: timestampMs('revoked_at'),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		lastUsedAt: timestampMs('last_used_at')
	},
	(table) => [
		unique('conversation_embed_resume_credential_organization_id_uidx').on(
			table.organizationId,
			table.id
		),
		unique('conversation_embed_resume_credential_hash_uidx').on(table.credentialHash),
		index('conversation_embed_resume_credential_placement_participant_idx').on(
			table.organizationId,
			table.placementId,
			table.participantId,
			table.expiresAt
		),
		index('conversation_embed_resume_credential_expiry_idx').on(
			table.organizationId,
			table.expiresAt
		),
		foreignKey({
			name: 'conversation_embed_resume_credential_placement_fk',
			columns: [table.organizationId, table.placementId],
			foreignColumns: [conversationEmbedPlacements.organizationId, conversationEmbedPlacements.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_embed_resume_credential_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		check(
			'conversation_embed_resume_credential_hash_check',
			sql`length(${table.credentialHash}) = 64 and ${table.credentialHash} ~ '^[0-9a-f]+$'`
		),
		check(
			'conversation_embed_resume_credential_origin_check',
			sql`length(${table.origin}) between 1 and 2048 and ${table.origin} = btrim(${table.origin})`
		),
		check(
			'conversation_embed_resume_credential_security_generation_check',
			sql`${table.securityGeneration} > 0`
		),
		check(
			'conversation_embed_resume_credential_expiry_check',
			sql`${table.expiresAt} > ${table.createdAt}`
		),
		check(
			'conversation_embed_resume_credential_revocation_check',
			sql`${table.revokedAt} is null or ${table.revokedAt} >= ${table.createdAt}`
		)
	]
);

export const conversationEmbedHostSubjectMappings = pgTable(
	'conversation_embed_host_subject_mapping',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		hostId: text('host_id').notNull(),
		externalSubjectDigest: text('external_subject_digest').notNull(),
		participantId: text('participant_id').notNull(),
		keyVersion: integer('key_version').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		unique('conversation_embed_host_subject_mapping_organization_id_uidx').on(
			table.organizationId,
			table.id
		),
		unique('conversation_embed_host_subject_mapping_digest_uidx').on(
			table.organizationId,
			table.hostId,
			table.keyVersion,
			table.externalSubjectDigest
		),
		index('conversation_embed_host_subject_mapping_participant_idx').on(
			table.organizationId,
			table.participantId,
			table.hostId
		),
		foreignKey({
			name: 'conversation_embed_host_subject_mapping_host_fk',
			columns: [table.organizationId, table.hostId],
			foreignColumns: [conversationEmbedHosts.organizationId, conversationEmbedHosts.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_embed_host_subject_mapping_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		check(
			'conversation_embed_host_subject_mapping_digest_check',
			sql`length(${table.externalSubjectDigest}) = 64 and ${table.externalSubjectDigest} ~ '^[0-9a-f]+$'`
		),
		check('conversation_embed_host_subject_mapping_key_version_check', sql`${table.keyVersion} > 0`)
	]
);
