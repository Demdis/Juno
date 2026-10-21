import { sql } from 'drizzle-orm';
import { check, foreignKey, jsonb, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';
import { analysisResults } from './analysis.schema';
import { conversationFlowCards } from './conversation-flow.schema';

/** Immutable safe aggregates; no membership or raw-answer projection. */
export const clusterResultCardOutputs = pgTable(
	'cluster_result_card_output',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		resultId: text('result_id').notNull(),
		flowCardId: text('flow_card_id').notNull(),
		aggregate: jsonb('aggregate').$type<unknown>().notNull()
	},
	(table) => [
		primaryKey({
			name: 'cluster_result_card_output_pk',
			columns: [table.organizationId, table.conversationId, table.resultId, table.flowCardId]
		}),
		foreignKey({
			name: 'cluster_result_card_output_result_fk',
			columns: [table.organizationId, table.conversationId, table.resultId],
			foreignColumns: [
				analysisResults.organizationId,
				analysisResults.conversationId,
				analysisResults.id
			]
		}).onDelete('cascade'),
		foreignKey({
			name: 'cluster_result_card_output_card_fk',
			columns: [table.organizationId, table.conversationId, table.flowCardId],
			foreignColumns: [
				conversationFlowCards.organizationId,
				conversationFlowCards.conversationId,
				conversationFlowCards.id
			]
		}).onDelete('restrict'),
		check(
			'cluster_result_card_output_version_check',
			sql`jsonb_typeof(${table.aggregate}) = 'object' and ${table.aggregate} @> '{"schemaVersion": 1}'::jsonb and coalesce(${table.aggregate}->'card'->>'id' = ${table.flowCardId}, false)`
		)
	]
);
