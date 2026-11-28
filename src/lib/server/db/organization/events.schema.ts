import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import { check, index, jsonb, pgTable, text } from 'drizzle-orm/pg-core';
import { conversations } from './conversations.schema';
import { organizationState } from './tenancy.schema';

export const organizationEventTypes = [
	'member.role.updated',
	'conversation.access.granted',
	'conversation.access.updated',
	'conversation.access.revoked',
	'conversation.created',
	'conversation.settings.updated',
	'conversation.flow-card.created',
	'conversation.flow-card.updated',
	'conversation.flow-card.replaced',
	'conversation.flow-card.reordered',
	'conversation.flow-card.archived',
	'conversation.opened',
	'conversation.closed',
	'conversation.returned-to-draft',
	'conversation.archived',
	'conversation.report.created',
	'conversation.report.configuration-updated',
	'conversation.report.visibility-updated',
	'conversation.report.presentation-updated',
	'conversation.report.note-updated',
	'conversation.report.deleted',
	'conversation.analysis.exploratory-run-requested',
	'conversation.embed-policy.created',
	'conversation.embed-policy.updated',
	'conversation.embed-host.created',
	'conversation.embed-host.updated',
	'conversation.embed-placement.created',
	'conversation.embed-placement.updated',
	'conversation.embed-placement.status-updated',
	'conversation.embed-placement.locator-rotated',
	'conversation.embed-placement.security-generation-advanced',
	'source.created',
	'source.updated',
	'source.enabled',
	'source.disabled',
	'source.note.updated',
	'ambassador.invitation.created',
	'ambassador.invitation.revoked',
	'ambassador.invitation.accepted',
	'ambassador.assignment.activated',
	'ambassador.assignment.revoked',
	'ambassador.source.associated',
	'ambassador.scoreboard.created',
	'ambassador.scoreboard.updated',
	'statement.submitted',
	'statement.translation.saved',
	'statement.translation.deleted',
	'statement.moderation.assessed',
	'statement.moderation.assessment-failed',
	'statement.moderation.approved',
	'statement.moderation.rejected',
	'statement.moderation.reverted',
	'statement.reworded',
	'statement.archived'
] as const;

export type OrganizationEventType = (typeof organizationEventTypes)[number];
export type OrganizationEventActorType = 'user' | 'participant' | 'system';
export type OrganizationEventVisibility = 'private' | 'participant' | 'public';
export type OrganizationEventRetentionClass = 'standard' | 'permanent';
export type OrganizationEventSubjectType =
	| 'member'
	| 'conversation'
	| 'flow-card'
	| 'report'
	| 'analysis-run'
	| 'conversation-embed-policy'
	| 'conversation-embed-host'
	| 'conversation-embed-placement'
	| 'source'
	| 'statement'
	| 'ambassador-invitation'
	| 'ambassador-assignment'
	| 'ambassador-scoreboard';

/**
 * Append-only organization-domain history. Operational diagnostics belong in
 * evlog; this table records durable product actions and accountability history.
 */
export const organizationEvents = pgTable(
	'organization_event',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		conversationId: text('conversation_id').references(() => conversations.id, {
			onDelete: 'restrict'
		}),
		actorType: text('actor_type').$type<OrganizationEventActorType>().notNull(),
		actorId: text('actor_id'),
		eventType: text('event_type').$type<OrganizationEventType>().notNull(),
		subjectType: text('subject_type').$type<OrganizationEventSubjectType>().notNull(),
		subjectId: text('subject_id'),
		visibility: text('visibility').$type<OrganizationEventVisibility>().notNull(),
		retentionClass: text('retention_class').$type<OrganizationEventRetentionClass>().notNull(),
		data: jsonb('data').$type<Record<string, unknown>>().notNull(),
		occurredAt: timestampMs('occurred_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		index('organization_event_organization_occurred_idx').on(
			table.organizationId,
			table.occurredAt
		),
		index('organization_event_conversation_occurred_idx').on(
			table.organizationId,
			table.conversationId,
			table.occurredAt
		),
		index('organization_event_subject_occurred_idx').on(
			table.organizationId,
			table.subjectType,
			table.subjectId,
			table.occurredAt
		),
		index('organization_event_actor_occurred_idx').on(
			table.organizationId,
			table.actorType,
			table.actorId,
			table.occurredAt
		),
		index('organization_event_visibility_occurred_idx').on(
			table.organizationId,
			table.visibility,
			table.occurredAt
		),
		check(
			'organization_event_actor_type_check',
			sql`${table.actorType} in ('user', 'participant', 'system')`
		),
		check(
			'organization_event_actor_id_check',
			sql`(${table.actorType} = 'system' and ${table.actorId} is null) or (${table.actorType} in ('user', 'participant') and ${table.actorId} is not null)`
		),
		check(
			'organization_event_visibility_check',
			sql`${table.visibility} in ('private', 'participant', 'public')`
		),
		check(
			'organization_event_retention_class_check',
			sql`${table.retentionClass} in ('standard', 'permanent')`
		),
		check(
			'organization_event_event_type_check',
			sql`${table.eventType} in (
				'member.role.updated',
				'conversation.access.granted',
				'conversation.access.updated',
				'conversation.access.revoked',
				'conversation.created',
				'conversation.settings.updated',
				'conversation.flow-card.created',
				'conversation.flow-card.updated',
				'conversation.flow-card.replaced',
				'conversation.flow-card.reordered',
				'conversation.flow-card.archived',
				'conversation.opened',
				'conversation.closed',
				'conversation.returned-to-draft',
				'conversation.archived',
				'conversation.report.created',
				'conversation.report.configuration-updated',
				'conversation.report.visibility-updated',
				'conversation.report.presentation-updated',
				'conversation.report.note-updated',
				'conversation.report.deleted',
				'conversation.analysis.exploratory-run-requested',
				'conversation.embed-policy.created',
				'conversation.embed-policy.updated',
				'conversation.embed-host.created',
				'conversation.embed-host.updated',
				'conversation.embed-placement.created',
				'conversation.embed-placement.updated',
				'conversation.embed-placement.status-updated',
				'conversation.embed-placement.locator-rotated',
				'conversation.embed-placement.security-generation-advanced',
				'source.created',
				'source.updated',
				'source.enabled',
				'source.disabled',
				'source.note.updated',
				'ambassador.invitation.created',
				'ambassador.invitation.revoked',
				'ambassador.invitation.accepted',
				'ambassador.assignment.activated',
				'ambassador.assignment.revoked',
				'ambassador.source.associated',
				'ambassador.scoreboard.created',
				'ambassador.scoreboard.updated',
				'statement.submitted',
				'statement.translation.saved',
				'statement.translation.deleted',
				'statement.moderation.assessed',
	'statement.moderation.assessment-failed',
	'statement.moderation.approved',
				'statement.moderation.rejected',
				'statement.moderation.reverted',
				'statement.reworded',
				'statement.archived'
			)`
		),
		check(
			'organization_event_subject_type_check',
			sql`${table.subjectType} in ('member', 'conversation', 'flow-card', 'report', 'analysis-run', 'conversation-embed-policy', 'conversation-embed-host', 'conversation-embed-placement', 'source', 'statement', 'ambassador-invitation', 'ambassador-assignment', 'ambassador-scoreboard')`
		)
	]
);
