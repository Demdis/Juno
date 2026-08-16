import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { organization, user } from './auth.schema';

export const platformBootstrap = sqliteTable(
	'platform_bootstrap',
	{
		id: text('id').primaryKey(),
		rootUserId: text('root_user_id')
			.notNull()
			.unique()
			.references(() => user.id, { onDelete: 'restrict' }),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [check('platform_bootstrap_id_check', sql`${table.id} = 'root-administrator'`)]
);

export const organizationRegistrationRequests = sqliteTable(
	'organization_registration_request',
	{
		id: text('id').primaryKey(),
		applicantUserId: text('applicant_user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'restrict' }),
		proposedName: text('proposed_name').notNull(),
		proposedSlug: text('proposed_slug').notNull(),
		contactEmail: text('contact_email').notNull(),
		message: text('message'),
		logo: text('logo'),
		status: text('status', {
			enum: ['pending', 'provisioning', 'approved', 'rejected', 'failed']
		})
			.default('pending')
			.notNull(),
		reviewedByUserId: text('reviewed_by_user_id').references(() => user.id, {
			onDelete: 'restrict'
		}),
		reviewedAt: integer('reviewed_at', { mode: 'timestamp_ms' }),
		decisionNote: text('decision_note'),
		organizationId: text('organization_id').references(() => organization.id, {
			onDelete: 'restrict'
		}),
		lastErrorCode: text('last_error_code'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		uniqueIndex('organization_registration_request_active_slug_uidx')
			.on(table.proposedSlug)
			.where(sql`${table.status} in ('pending', 'provisioning', 'failed')`),
		index('organization_registration_request_status_created_idx').on(table.status, table.createdAt),
		check(
			'organization_registration_request_status_check',
			sql`${table.status} in ('pending', 'provisioning', 'approved', 'rejected', 'failed')`
		),
		check(
			'organization_registration_request_state_check',
			sql`(
				(${table.status} = 'pending' and ${table.reviewedByUserId} is null and ${table.reviewedAt} is null and ${table.organizationId} is null)
				or (${table.status} in ('provisioning', 'failed') and ${table.reviewedByUserId} is not null and ${table.reviewedAt} is not null)
				or (${table.status} = 'approved' and ${table.reviewedByUserId} is not null and ${table.reviewedAt} is not null and ${table.organizationId} is not null)
				or (${table.status} = 'rejected' and ${table.reviewedByUserId} is not null and ${table.reviewedAt} is not null and ${table.organizationId} is null)
			)`
		)
	]
);

export const organizationDomains = sqliteTable(
	'organization_domain',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organization.id, { onDelete: 'cascade' }),
		domain: text('domain').notNull(),
		verifiedAt: integer('verified_at', { mode: 'timestamp_ms' }),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [
		uniqueIndex('organization_domain_organization_domain_uidx').on(
			table.organizationId,
			table.domain
		),
		index('organization_domain_domain_idx').on(table.domain)
	]
);

export const identityLinkOperations = sqliteTable(
	'identity_link_operation',
	{
		id: text('id').primaryKey(),
		anonymousUserId: text('anonymous_user_id').notNull(),
		targetUserId: text('target_user_id').notNull(),
		status: text('status', {
			enum: ['pending_confirmation', 'processing', 'completed', 'cancelled', 'failed']
		})
			.default('pending_confirmation')
			.notNull(),
		confirmedAt: integer('confirmed_at', { mode: 'timestamp_ms' }),
		completedAt: integer('completed_at', { mode: 'timestamp_ms' }),
		lastErrorCode: text('last_error_code'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		uniqueIndex('identity_link_operation_users_uidx').on(table.anonymousUserId, table.targetUserId),
		index('identity_link_operation_status_idx').on(table.status, table.createdAt),
		check(
			'identity_link_operation_distinct_users_check',
			sql`${table.anonymousUserId} <> ${table.targetUserId}`
		),
		check(
			'identity_link_operation_status_check',
			sql`${table.status} in ('pending_confirmation', 'processing', 'completed', 'cancelled', 'failed')`
		)
	]
);

export const userPreferences = sqliteTable(
	'user_preference',
	{
		userId: text('user_id')
			.primaryKey()
			.references(() => user.id, { onDelete: 'cascade' }),
		preferredLanguage: text('preferred_language').notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		check(
			'user_preference_language_check',
			sql`length(${table.preferredLanguage}) between 2 and 35`
		)
	]
);

export const controlAuditEvents = sqliteTable(
	'control_audit_event',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id'),
		actorUserId: text('actor_user_id'),
		action: text('action').notNull(),
		targetType: text('target_type').notNull(),
		targetId: text('target_id'),
		metadata: text('metadata', { mode: 'json' }).$type<Record<string, unknown>>(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [
		index('control_audit_event_organization_created_idx').on(table.organizationId, table.createdAt),
		index('control_audit_event_actor_created_idx').on(table.actorUserId, table.createdAt)
	]
);
