import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import { check, integer, pgTable, text } from 'drizzle-orm/pg-core';

export const organizationState = pgTable(
	'organization_state',
	{
		organizationId: text('organization_id').primaryKey(),
		participantVersion: integer('participant_version').default(0).notNull(),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		check('organization_state_participant_version_check', sql`${table.participantVersion} >= 0`)
	]
);
