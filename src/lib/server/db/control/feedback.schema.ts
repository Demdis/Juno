import { sql } from 'drizzle-orm';
import { check, index, jsonb, pgTable, text } from 'drizzle-orm/pg-core';
import { jsonbArrayDefault, timestampMs, timestampMsDefault } from '../columns';
import { user } from './auth.schema';
import type { PlatformFeedbackContext, PlatformFeedbackScreenshot } from '$lib/feedback/types';

/** Testing-phase app feedback. Submitters read only their own rows; platform admins read all. */
export const platformFeedback = pgTable(
	'platform_feedback',
	{
		id: text('id').primaryKey(),
		userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
		path: text('path').notNull(),
		body: text('body').notNull(),
		context: jsonb('context').$type<PlatformFeedbackContext>(),
		screenshots: jsonb('screenshots')
			.$type<PlatformFeedbackScreenshot[]>()
			.default(jsonbArrayDefault)
			.notNull(),
		status: text('status', { enum: ['open', 'done', 'rejected'] })
			.default('open')
			.notNull(),
		statusUpdatedAt: timestampMs('status_updated_at'),
		statusUpdatedByUserId: text('status_updated_by_user_id').references(() => user.id, {
			onDelete: 'set null'
		}),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		index('platform_feedback_user_created_idx').on(table.userId, table.createdAt),
		index('platform_feedback_created_idx').on(table.createdAt),
		check(
			'platform_feedback_body_length_check',
			sql`char_length(${table.body}) between 1 and 4000`
		),
		check('platform_feedback_status_check', sql`${table.status} in ('open', 'done', 'rejected')`),
		check('platform_feedback_path_length_check', sql`char_length(${table.path}) between 1 and 2000`)
	]
);

/** Internal triage notes on feedback. Only platform administrators read or write them. */
export const platformFeedbackComments = pgTable(
	'platform_feedback_comment',
	{
		id: text('id').primaryKey(),
		feedbackId: text('feedback_id')
			.notNull()
			.references(() => platformFeedback.id, { onDelete: 'cascade' }),
		authorUserId: text('author_user_id').references(() => user.id, { onDelete: 'set null' }),
		body: text('body').notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull()
	},
	(table) => [
		index('platform_feedback_comment_feedback_created_idx').on(table.feedbackId, table.createdAt),
		check(
			'platform_feedback_comment_body_length_check',
			sql`char_length(${table.body}) between 1 and 4000`
		)
	]
);
