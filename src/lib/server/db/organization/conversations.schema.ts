import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault, jsonbArrayDefault } from '../columns';
import {
	unique,
	boolean,
	check,
	foreignKey,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text
} from 'drizzle-orm/pg-core';
import type { VotingButtonConfiguration } from '$lib/conversation-voting/voting-buttons';
import { participants } from './participants.schema';
import { organizationSources } from './sources.schema';
import { organizationState } from './tenancy.schema';

export const conversations = pgTable(
	'conversation',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		slug: text('slug').notNull(),
		title: text('title').notNull(),
		description: text('description'),
		coverImage: text('cover_image'),
		markdownHeader: text('markdown_header'),
		markdownFooter: text('markdown_footer'),
		accessMode: text('access_mode', {
			enum: ['public_listed', 'public_unlisted', 'private']
		})
			.default('public_unlisted')
			.notNull(),
		authenticationRequired: boolean('authentication_required').default(false).notNull(),
		participantStatementsEnabled: boolean('participant_statements_enabled').default(true).notNull(),
		pendingStatementsVisible: boolean('pending_statements_visible').default(true).notNull(),
		butterflyEnabled: boolean('butterfly_enabled').default(true).notNull(),
		status: text('status', { enum: ['draft', 'open', 'closed', 'archived'] })
			.default('draft')
			.notNull(),
		defaultLanguage: text('default_language').default('en').notNull(),
		additionalLanguages: jsonb('additional_languages')
			.$type<string[]>()
			.default(jsonbArrayDefault)
			.notNull(),
		votingButtons: jsonb('voting_buttons').$type<VotingButtonConfiguration>(),
		initialVoteTarget: integer('initial_vote_target').default(8).notNull(),
		voteVersion: integer('vote_version').default(0).notNull(),
		analysisInputVersion: integer('analysis_input_version').default(0).notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		unique('conversation_organization_id_uidx').on(table.organizationId, table.id),
		unique('conversation_organization_slug_uidx').on(table.organizationId, table.slug),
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
		check(
			'conversation_additional_languages_json_check',
			sql`jsonb_typeof(${table.additionalLanguages}) = 'array'`
		),
		check(
			'conversation_voting_buttons_json_check',
			sql`${table.votingButtons} is null or (jsonb_typeof(${table.votingButtons}) = 'object')`
		),
		check('conversation_initial_vote_target_check', sql`${table.initialVoteTarget} >= 0`),
		check('conversation_vote_version_check', sql`${table.voteVersion} >= 0`),
		check('conversation_analysis_input_version_check', sql`${table.analysisInputVersion} >= 0`)
	]
);

export const statements = pgTable(
	'statement',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		participantId: text('participant_id'),
		sourceId: text('source_id'),
		channel: text('channel'),
		body: text('body').notNull(),
		originalLanguage: text('original_language').default('en').notNull(),
		authorName: text('author_name'),
		authorAvatarUrl: text('author_avatar_url'),
		/**
		 * Stable per-conversation display number (1, 2, 3, ...). Assigned by the database insert
		 * trigger from `conversation_number_sequence`, never reused, and immutable afterwards.
		 */
		number: integer('number')
			.notNull()
			.$defaultFn(() => sql`null`),
		status: text('status', { enum: ['draft', 'published', 'rejected', 'archived'] })
			.default('draft')
			.notNull(),
		rejectionComment: text('rejection_comment'),
		rejectionType: text('rejection_type'),
		moderatedByUserId: text('moderated_by_user_id'),
		moderatedAt: timestampMs('moderated_at'),
		position: integer('position'),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		unique('statement_organization_conversation_id_uidx').on(
			table.organizationId,
			table.conversationId,
			table.id
		),
		unique('statement_conversation_number_uidx').on(
			table.organizationId,
			table.conversationId,
			table.number
		),
		index('statement_conversation_status_position_idx').on(
			table.organizationId,
			table.conversationId,
			table.status,
			table.position,
			table.id
		),
		index('statement_conversation_participant_idx').on(
			table.organizationId,
			table.conversationId,
			table.participantId
		),
		index('statement_conversation_source_idx').on(
			table.organizationId,
			table.conversationId,
			table.sourceId,
			table.createdAt
		),
		foreignKey({
			name: 'statement_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'statement_participant_fk',
			columns: [table.organizationId, table.participantId],
			foreignColumns: [participants.organizationId, participants.id]
		}).onDelete('restrict'),
		foreignKey({
			name: 'statement_source_fk',
			columns: [table.organizationId, table.sourceId],
			foreignColumns: [organizationSources.organizationId, organizationSources.id]
		}).onDelete('restrict'),
		check(
			'statement_status_check',
			sql`${table.status} in ('draft', 'published', 'rejected', 'archived')`
		),
		check(
			'statement_original_language_check',
			sql`length(${table.originalLanguage}) between 2 and 35`
		),
		check(
			'statement_channel_check',
			sql`${table.channel} is null or (
				length(${table.channel}) between 1 and 200 and ${table.channel} = btrim(${table.channel})
			)`
		),
		check(
			'statement_participant_provenance_check',
			sql`${table.participantId} is not null or (${table.sourceId} is null and ${table.channel} is null)`
		),
		check('statement_position_check', sql`${table.position} >= 0`),
		check('statement_number_check', sql`${table.number} >= 1`)
	]
);

/**
 * Last display number handed out per conversation and numbered subject. Statements and flow
 * cards have independent sequences. Rows are maintained only by the `assign_conversation_number`
 * insert trigger; the row lock taken by its upsert serializes concurrent inserts.
 */
export const conversationNumberSequences = pgTable(
	'conversation_number_sequence',
	{
		organizationId: text('organization_id').notNull(),
		conversationId: text('conversation_id').notNull(),
		subjectType: text('subject_type', { enum: ['statement', 'flow-card'] }).notNull(),
		lastNumber: integer('last_number').notNull()
	},
	(table) => [
		primaryKey({
			name: 'conversation_number_sequence_pk',
			columns: [table.organizationId, table.conversationId, table.subjectType]
		}),
		foreignKey({
			name: 'conversation_number_sequence_conversation_fk',
			columns: [table.organizationId, table.conversationId],
			foreignColumns: [conversations.organizationId, conversations.id]
		}).onDelete('cascade'),
		check(
			'conversation_number_sequence_subject_type_check',
			sql`${table.subjectType} in ('statement', 'flow-card')`
		),
		check('conversation_number_sequence_last_number_check', sql`${table.lastNumber} >= 0`)
	]
);
