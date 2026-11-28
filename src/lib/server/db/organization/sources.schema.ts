import { sql } from 'drizzle-orm';
import { timestampMs, timestampMsDefault } from '../columns';
import { check, foreignKey, index, pgTable, primaryKey, text, unique } from 'drizzle-orm/pg-core';
import { organizationState } from './tenancy.schema';

export const organizationSources = pgTable(
	'organization_source',
	{
		id: text('id').primaryKey(),
		organizationId: text('organization_id')
			.notNull()
			.references(() => organizationState.organizationId, { onDelete: 'restrict' }),
		name: text('name').notNull(),
		slug: text('slug').notNull(),
		status: text('status', { enum: ['active', 'disabled'] })
			.default('active')
			.notNull(),
		note: text('note'),
		createdAt: timestampMs('created_at').default(timestampMsDefault).notNull(),
		updatedAt: timestampMs('updated_at')
			.default(timestampMsDefault)
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		unique('organization_source_organization_id_uidx').on(table.organizationId, table.id),
		unique('organization_source_organization_slug_uidx').on(table.organizationId, table.slug),
		index('organization_source_organization_status_name_idx').on(
			table.organizationId,
			table.status,
			table.name
		),
		check('organization_source_name_check', sql`length(btrim(${table.name})) > 0`),
		check(
			'organization_source_slug_check',
			sql`${table.slug} = lower(${table.slug}) and ${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`
		),
		check('organization_source_status_check', sql`${table.status} in ('active', 'disabled')`)
	]
);

export const organizationSourceTags = pgTable(
	'organization_source_tag',
	{
		organizationId: text('organization_id').notNull(),
		sourceId: text('source_id').notNull(),
		tag: text('tag').notNull()
	},
	(table) => [
		primaryKey({
			name: 'organization_source_tag_pk',
			columns: [table.organizationId, table.sourceId, table.tag]
		}),
		index('organization_source_tag_filter_idx').on(table.organizationId, table.tag, table.sourceId),
		foreignKey({
			name: 'organization_source_tag_source_fk',
			columns: [table.organizationId, table.sourceId],
			foreignColumns: [organizationSources.organizationId, organizationSources.id]
		}).onDelete('cascade'),
		check(
			'organization_source_tag_value_check',
			sql`length(btrim(${table.tag})) > 0 and ${table.tag} = btrim(${table.tag})`
		)
	]
);
