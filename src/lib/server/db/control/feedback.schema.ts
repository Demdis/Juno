import { sql } from 'drizzle-orm';
import { check, index, jsonb, pgTable, text } from 'drizzle-orm/pg-core';
import { jsonbArrayDefault, timestampMs, timestampMsDefault } from '../columns';
import { user } from './auth.schema';
import type { PlatformFeedbackContext, PlatformFeedbackScreenshot } from '$lib/feedback/types';

/**
 * Testing-phase app feedback. Submitters read only their own rows; platform admins read all and
 * mark rows done.
 */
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
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		/** Set when a platform admin marks the feedback done; null while it is open. */
		resolvedAt: timestampMs('resolved_at'),
		resolvedByUserId: text('resolved_by_user_id').references(() => user.id, {
			onDelete: 'set null'
		})
	},
	(table) => [
		index('platform_feedback_user_created_idx').on(table.userId, table.createdAt),
		index('platform_feedback_created_idx').on(table.createdAt),
		check(
			'platform_feedback_body_length_check',
			sql`char_length(${table.body}) between 1 and 4000`
		),
		check('platform_feedback_path_length_check', sql`char_length(${table.path}) between 1 and 2000`)
	]
);
