import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import { unique, check, foreignKey, index, integer, pgTable, text } from 'drizzle-orm/pg-core';
import { organizationState } from './tenancy.schema';

export const participants = pgTable(
	'participant',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		memberId: text('member_id'),
		status: text('status', { enum: ['anonymous', 'active', 'detached', 'merged'] })
			.default('active')
			.notNull(),
		mergedIntoId: text('merged_into_id'),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		linkedAt: timestampMs('linked_at')
	},
	(table) => [
		unique('participant_organization_id_uidx').on(table.organizationId, table.id),
		unique('participant_organization_member_uidx').on(table.organizationId, table.memberId),
		index('participant_organization_status_idx').on(table.organizationId, table.status),
		foreignKey({
			name: 'participant_merged_into_fk',
			columns: [table.organizationId, table.mergedIntoId],
			foreignColumns: [table.organizationId, table.id]
		}).onDelete('restrict'),
		check(
			'participant_state_check',
			sql`(
				(${table.status} = 'anonymous' and ${table.memberId} is null and ${table.mergedIntoId} is null)
				or (${table.status} = 'active' and ${table.memberId} is not null and ${table.mergedIntoId} is null)
				or (${table.status} = 'detached' and ${table.memberId} is null and ${table.mergedIntoId} is null)
				or (${table.status} = 'merged' and ${table.memberId} is null and ${table.mergedIntoId} is not null)
			)`
		),
		check(
			'participant_not_merged_into_self_check',
			sql`${table.mergedIntoId} is null or ${table.mergedIntoId} <> ${table.id}`
		)
	]
);

export const participantMerges = pgTable(
	'participant_merge',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		sourceParticipantId: text('source_participant_id').notNull(),
		targetParticipantId: text('target_participant_id').notNull(),
		participantVersion: integer('participant_version').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		unique('participant_merge_organization_id_uidx').on(table.organizationId, table.id),
		unique('participant_merge_source_uidx').on(table.organizationId, table.sourceParticipantId),
		unique('participant_merge_version_uidx').on(table.organizationId, table.participantVersion),
		foreignKey({
			name: 'participant_merge_source_fk',
			columns: [table.organizationId, table.sourceParticipantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'participant_merge_target_fk',
			columns: [table.organizationId, table.targetParticipantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		check(
			'participant_merge_distinct_participants_check',
			sql`${table.sourceParticipantId} <> ${table.targetParticipantId}`
		),
		check('participant_merge_version_check', sql`${table.participantVersion} > 0`)
	]
);
