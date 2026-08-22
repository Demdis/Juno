import { readFileSync } from 'node:fs';
import { and, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createOrganizationDb } from './client';
import { organizationSources, organizationSourceTags } from './sources.schema';
import { organizationState } from './tenancy.schema';

const connectionStringFromDevVars = () => {
	try {
		for (const line of readFileSync('.dev.vars', 'utf8').split('\n')) {
			const match = line.match(/^ORGANIZATION_DATABASE_URL\s*=\s*(.*)$/);
			if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
		}
	} catch {
		return undefined;
	}
	return undefined;
};

const connectionString = process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars();
const database = connectionString ? createOrganizationDb(connectionString) : undefined;
const organizations = ['org_source_schema_a', 'org_source_schema_b'] as const;

const clean = async () => {
	if (!database) return;
	for (const organizationId of organizations) {
		await database
			.delete(organizationSources)
			.where(eq(organizationSources.organizationId, organizationId));
		await database
			.delete(organizationState)
			.where(eq(organizationState.organizationId, organizationId));
	}
};

beforeAll(async () => {
	if (!database) return;
	await clean();
	await database
		.insert(organizationState)
		.values(organizations.map((organizationId) => ({ organizationId })));
});

afterAll(clean);

describe.skipIf(!database)('organization source schema', () => {
	it('scopes stable slugs to an organization and permits renaming without changing them', async () => {
		if (!database) return;
		await database.insert(organizationSources).values([
			{
				id: 'source_schema_a',
				organizationId: organizations[0],
				name: 'Daily News',
				slug: 'daily-news'
			},
			{
				id: 'source_schema_b',
				organizationId: organizations[1],
				name: 'Daily News',
				slug: 'daily-news'
			}
		]);

		await expect(
			database.insert(organizationSources).values({
				id: 'source_schema_duplicate',
				organizationId: organizations[0],
				name: 'Another publication',
				slug: 'daily-news'
			})
		).rejects.toThrow();

		await database
			.update(organizationSources)
			.set({ name: 'Renamed publication' })
			.where(
				and(
					eq(organizationSources.organizationId, organizations[0]),
					eq(organizationSources.id, 'source_schema_a')
				)
			);
		const [renamed] = await database
			.select({ name: organizationSources.name, slug: organizationSources.slug })
			.from(organizationSources)
			.where(eq(organizationSources.id, 'source_schema_a'));
		expect(renamed).toEqual({ name: 'Renamed publication', slug: 'daily-news' });
	});

	it('rejects invalid names, slugs, and states', async () => {
		if (!database) return;
		await expect(
			database.insert(organizationSources).values({
				id: 'source_schema_blank',
				organizationId: organizations[0],
				name: '   ',
				slug: 'blank-name'
			})
		).rejects.toThrow();
		await expect(
			database.insert(organizationSources).values({
				id: 'source_schema_bad_slug',
				organizationId: organizations[0],
				name: 'Bad slug',
				slug: 'Bad Slug'
			})
		).rejects.toThrow();
		await expect(
			database.execute(sql`
				insert into organization_source (id, organization_id, name, slug, status)
				values ('source_schema_bad_status', ${organizations[0]}, 'Bad status', 'bad-status', 'unknown')
			`)
		).rejects.toThrow();
	});

	it('stores exact free-form tags without a shared taxonomy and enforces tenant ownership', async () => {
		if (!database) return;
		await database.insert(organizationSourceTags).values([
			{
				organizationId: organizations[0],
				sourceId: 'source_schema_a',
				tag: 'ambassador'
			},
			{
				organizationId: organizations[0],
				sourceId: 'source_schema_a',
				tag: 'News Media'
			}
		]);

		const matches = await database
			.select({ tag: organizationSourceTags.tag })
			.from(organizationSourceTags)
			.where(
				and(
					eq(organizationSourceTags.organizationId, organizations[0]),
					eq(organizationSourceTags.tag, 'News Media')
				)
			);
		expect(matches).toEqual([{ tag: 'News Media' }]);

		await expect(
			database.insert(organizationSourceTags).values({
				organizationId: organizations[0],
				sourceId: 'source_schema_a',
				tag: 'ambassador'
			})
		).rejects.toThrow();
		await expect(
			database.insert(organizationSourceTags).values({
				organizationId: organizations[1],
				sourceId: 'source_schema_a',
				tag: 'cross-tenant'
			})
		).rejects.toThrow();
		await expect(
			database.insert(organizationSourceTags).values({
				organizationId: organizations[0],
				sourceId: 'source_schema_a',
				tag: ' padded '
			})
		).rejects.toThrow();
	});
});
