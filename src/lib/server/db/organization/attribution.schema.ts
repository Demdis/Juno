import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import { boolean, check, foreignKey, index, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
import { conversations } from './conversations.schema';
import { participants } from './participants.schema';
import { organizationSources } from './sources.schema';

export const conversationParticipantAttributions = pgTable(
	'conversation_participant_attribution',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id').notNull(),
		sourceId: text('source_id'),
		channel: text('channel'),
		participantCreated: boolean('participant_created').default(false).notNull(),
		firstEnteredAt: timestampMs('first_entered_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_participant_attribution_pk',
			columns: [table.organizationId, table.conversationId, table.participantId]
		}),
		index('conversation_participant_attribution_source_idx').on(
			table.organizationId,
			table.conversationId,
			table.sourceId,
			table.participantId
		),
		foreignKey({
			name: 'conversation_participant_attribution_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_participant_attribution_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'conversation_participant_attribution_source_fk',
			columns: [table.organizationId, table.sourceId],
			foreignColumns: [organizationSources.organizationId, organizationSources.id]
		}).onDelete('restrict'),
		check(
			'conversation_participant_attribution_channel_check',
			sql`${table.channel} is null or (
				length(${table.channel}) between 1 and 200
				and ${table.channel} = btrim(${table.channel})
			)`
		)
	]
);
