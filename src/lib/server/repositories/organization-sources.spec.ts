import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	organizationEvents,
	organizationSources,
	organizationState
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, eq } from 'drizzle-orm';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
	createOrganizationSourcesRepository,
	createParticipantSourceResolver,
	sourceSlugBase
} from './organization-sources';
import { createOrganizationDb } from '../db/organization/client';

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
const rollback = new Error('rollback test transaction');

const authorization = (allow = true) =>
	({
		user: { id: 'source-admin', isAnonymous: false },
		require: allow
			? vi.fn().mockResolvedValue(undefined)
			: vi.fn().mockRejectedValue(new Error('denied'))
	}) as unknown as OrganizationAuthorization;

const inRollbackTransaction = async (
	callback: (database: OrganizationDb, organizationId: string) => Promise<void>
) => {
	if (!database) return;
	await expect(
		database.transaction(async (transaction) => {
			const organizationId = `org_source_repository_${crypto.randomUUID()}`;
			await transaction.insert(organizationState).values({ organizationId });
			await callback(transaction as unknown as OrganizationDb, organizationId);
			throw rollback;
		})
	).rejects.toBe(rollback);
};

describe('source slug generation', () => {
	it('normalizes names and has a deterministic fallback', () => {
		expect(sourceSlugBase('  Denník Štandard  ')).toBe('dennik-standard');
		expect(sourceSlugBase('***')).toBe('source');
	});
});

describe.skipIf(!database)('organization sources repository', () => {
	it('creates stable collision-safe slugs and atomic audit events', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const repository = createOrganizationSourcesRepository(transaction, authorization());
			const first = await repository.create({
				organizationId,
				name: 'Daily News',
				note: 'Priority publication',
				tags: ['news', 'news', ' national ']
			});
			const second = await repository.create({ organizationId, name: 'Daily News' });

			expect(first).toMatchObject({
				name: 'Daily News',
				slug: 'daily-news',
				note: 'Priority publication',
				tags: ['national', 'news'],
				status: 'active'
			});
			expect(second.slug).toBe('daily-news-2');
			const events = await transaction
				.select({
					eventType: organizationEvents.eventType,
					subjectId: organizationEvents.subjectId
				})
				.from(organizationEvents)
				.where(eq(organizationEvents.organizationId, organizationId));
			expect(
				events.filter(({ subjectId }) => subjectId === first.id).map(({ eventType }) => eventType)
			).toEqual(expect.arrayContaining(['source.created', 'source.note.updated']));
		});
	});

	it('lists with search, status, and exact tag filters', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const repository = createOrganizationSourcesRepository(transaction, authorization());
			const news = await repository.create({
				organizationId,
				name: 'Local News',
				tags: ['News Media']
			});
			const ambassador = await repository.create({
				organizationId,
				name: 'Community ambassador',
				tags: ['ambassador']
			});
			await repository.setStatus({
				organizationId,
				sourceId: ambassador.id,
				status: 'disabled',
				expectedUpdatedAt: ambassador.updatedAt
			});

			expect(
				(await repository.list(organizationId, { search: 'local' })).map(({ id }) => id)
			).toEqual([news.id]);
			expect(
				(await repository.list(organizationId, { status: 'disabled' })).map(({ id }) => id)
			).toEqual([ambassador.id]);
			expect(
				(await repository.list(organizationId, { tag: 'News Media' })).map(({ id }) => id)
			).toEqual([news.id]);
			expect(await repository.list(organizationId, { tag: 'news media' })).toEqual([]);
		});
	});

	it('updates copy and tags without changing the slug, records note history, and rejects stale writes', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const repository = createOrganizationSourcesRepository(transaction, authorization());
			const created = await repository.create({ organizationId, name: 'Original name' });
			const updated = await repository.update({
				organizationId,
				sourceId: created.id,
				expectedUpdatedAt: created.updatedAt,
				name: 'Renamed source',
				note: 'New note',
				tags: ['publication']
			});

			expect(updated).toMatchObject({
				name: 'Renamed source',
				slug: 'original-name',
				note: 'New note',
				tags: ['publication']
			});
			await expect(
				repository.update({
					organizationId,
					sourceId: created.id,
					expectedUpdatedAt: created.updatedAt,
					name: 'Stale overwrite',
					note: null,
					tags: []
				})
			).rejects.toMatchObject({ status: 409 });
			const events = await transaction
				.select({ eventType: organizationEvents.eventType })
				.from(organizationEvents)
				.where(
					and(
						eq(organizationEvents.organizationId, organizationId),
						eq(organizationEvents.subjectId, created.id)
					)
				);
			expect(events.map(({ eventType }) => eventType)).toEqual(
				expect.arrayContaining(['source.created', 'source.updated', 'source.note.updated'])
			);
		});
	});

	it('enforces read/edit before database access', async () => {
		const deniedAuthorization = authorization(false);
		const repository = createOrganizationSourcesRepository(
			{} as OrganizationDb,
			deniedAuthorization
		);
		await expect(repository.list('org-denied')).rejects.toThrow('denied');
		await expect(
			repository.create({ organizationId: 'org-denied', name: 'Denied' })
		).rejects.toThrow('denied');
		expect(deniedAuthorization.require).toHaveBeenNthCalledWith(1, 'org-denied', {
			source: ['read']
		});
		expect(deniedAuthorization.require).toHaveBeenNthCalledWith(2, 'org-denied', {
			source: ['edit']
		});
	});

	it('resolves only active sources in the trusted organization', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const otherOrganizationId = `org_source_repository_other_${crypto.randomUUID()}`;
			await transaction.insert(organizationState).values({ organizationId: otherOrganizationId });
			const repository = createOrganizationSourcesRepository(transaction, authorization());
			const active = await repository.create({ organizationId, name: 'Active source' });
			const disabled = await repository.create({ organizationId, name: 'Disabled source' });
			await repository.setStatus({
				organizationId,
				sourceId: disabled.id,
				status: 'disabled',
				expectedUpdatedAt: disabled.updatedAt
			});
			await transaction.insert(organizationSources).values({
				id: crypto.randomUUID(),
				organizationId: otherOrganizationId,
				name: 'Other tenant',
				slug: 'other-tenant'
			});
			const resolver = createParticipantSourceResolver(transaction);

			await expect(resolver.resolveActive(organizationId, active.slug)).resolves.toEqual({
				id: active.id,
				slug: active.slug
			});
			await expect(resolver.resolveActive(organizationId, disabled.slug)).resolves.toBeNull();
			await expect(resolver.resolveActive(organizationId, 'missing')).resolves.toBeNull();
			await expect(resolver.resolveActive(organizationId, 'other-tenant')).resolves.toBeNull();
			await expect(resolver.resolveActive(organizationId, null)).resolves.toBeNull();
		});
	});
});
