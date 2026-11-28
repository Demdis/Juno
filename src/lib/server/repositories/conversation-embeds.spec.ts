import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationEmbedHosts,
	conversationEmbedPlacements,
	conversationEmbedHostSubjectMappings,
	conversationEmbedResumeCredentials,
	conversations,
	organizationEvents,
	organizationSources,
	organizationState,
	participants
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, eq, type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createOrganizationDb } from '../db/organization/client';
import { createConversationEmbedsRepository } from './conversation-embeds';
import {
	createHmacExternalSubjectDigester,
	createParticipantConversationEmbedsRepository
} from './participant-conversation-embeds';

const connectionStringFromDevVars = () => {
	try {
		for (const line of readFileSync('.dev.vars', 'utf8').split('\n')) {
			const match = line.match(/^ORGANIZATION_DATABASE_URL\s*=\s*(.*)$/);
			if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
		}
	} catch {
		return undefined;
	}
};
const connectionString = process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars();
const database = connectionString ? createOrganizationDb(connectionString) : undefined;
const rollback = new Error('rollback test transaction');

const authorization = (allow = true) =>
	({
		user: { id: 'embed-admin', isAnonymous: false },
		require: allow
			? vi.fn().mockResolvedValue(undefined)
			: vi.fn().mockRejectedValue(new Error('denied')),
		requireConversationPermission: allow
			? vi.fn().mockResolvedValue(undefined)
			: vi.fn().mockRejectedValue(new Error('denied'))
	}) as unknown as OrganizationAuthorization;

const inRollbackTransaction = async (
	callback: (
		database: OrganizationDb,
		organizationId: string,
		otherOrganizationId: string
	) => Promise<void>
) => {
	if (!database) return;
	await expect(
		database.transaction(async (transaction) => {
			const organizationId = `org_embed_${crypto.randomUUID()}`;
			const otherOrganizationId = `org_embed_other_${crypto.randomUUID()}`;
			await transaction
				.insert(organizationState)
				.values([{ organizationId }, { organizationId: otherOrganizationId }]);
			await transaction.insert(conversations).values([
				{
					id: 'conversation-main',
					organizationId,
					slug: `main-${crypto.randomUUID()}`,
					title: 'Main',
					status: 'open',
					accessMode: 'public_unlisted'
				},
				{
					id: 'conversation-other',
					organizationId,
					slug: `other-${crypto.randomUUID()}`,
					title: 'Other',
					status: 'open',
					accessMode: 'public_unlisted'
				},
				{
					id: 'conversation-private',
					organizationId,
					slug: `private-${crypto.randomUUID()}`,
					title: 'Private',
					status: 'open',
					accessMode: 'private'
				},
				{
					id: 'conversation-other-tenant',
					organizationId: otherOrganizationId,
					slug: `main-${crypto.randomUUID()}`,
					title: 'Other tenant',
					status: 'open',
					accessMode: 'public_unlisted'
				}
			]);
			await callback(transaction as unknown as OrganizationDb, organizationId, otherOrganizationId);
			throw rollback;
		})
	).rejects.toBe(rollback);
};

const createLegacyPlacement = async (
	transaction: OrganizationDb,
	input: typeof conversationEmbedPlacements.$inferInsert
) => {
	const [placement] = await transaction
		.insert(conversationEmbedPlacements)
		.values(input)
		.returning();
	return placement;
};

const legacyValues = () => ({
	id: crypto.randomUUID(),
	locator: crypto.randomUUID(),
	authorizationMode: 'legacy' as const,
	createdByUserId: 'embed-admin',
	updatedByUserId: 'embed-admin'
});

const configure = async (transaction: OrganizationDb, organizationId: string) => {
	const admin = createConversationEmbedsRepository(transaction, authorization());
	await admin.updatePolicy({
		organizationId,
		mode: 'allowlist',
		originRules: [
			'https://EXAMPLE.test:443',
			'https://*.partner.example.test',
			'https://second.example.test'
		],
		expectedUpdatedAt: null
	});
	const host = await admin.createHost({
		organizationId,
		name: 'Primary host',
		identityMode: 'host_provided',
		exactOrigins: ['https://example.test/', 'https://poll.partner.example.test']
	});
	await transaction.insert(organizationSources).values({
		id: 'source-main',
		organizationId,
		name: 'Embed source',
		slug: `embed-${crypto.randomUUID()}`
	});
	const placement = await createLegacyPlacement(transaction, {
		...legacyValues(),
		organizationId,
		conversationId: 'conversation-main',
		name: 'Homepage',
		hostId: host.id,
		originRules: ['https://example.test', 'https://poll.partner.example.test'],
		sourceId: 'source-main',
		channel: 'homepage'
	});
	return { admin, host, placement };
};

describe('conversation embed repository authorization', () => {
	it('separates organization policy/host and conversation publication permissions', async () => {
		const denied = authorization(false);
		const repository = createConversationEmbedsRepository({} as OrganizationDb, denied);
		await expect(repository.getPolicy('org')).rejects.toThrow('denied');
		await expect(
			repository.createHost({
				organizationId: 'org',
				name: 'Host',
				identityMode: 'juno_anonymous',
				exactOrigins: ['https://example.test']
			})
		).rejects.toThrow('denied');
		await expect(repository.listPlacements('org', 'conversation')).rejects.toThrow('denied');
		await expect(repository.getDistributionConfiguration('org', 'conversation')).rejects.toThrow(
			'denied'
		);
		expect(denied.require).toHaveBeenCalledWith('org', { organization: ['update'] });
		expect(denied.requireConversationPermission).toHaveBeenCalledWith('org', 'conversation', {
			conversation: ['publish']
		});
	});
});

// Focused orchestration tests; real SQL scoping/runtime coverage lives in the rollback tests below.
describe('legacy placement revocation guards (mocked database)', () => {
	const fixture = (legacy: { sourceId: string | null; originRules: string[] | null }) => {
		let row = {
			...legacyValues(),
			organizationId: 'org',
			conversationId: 'conversation',
			name: 'Legacy',
			hostId: 'host',
			sourceId: legacy.sourceId,
			originRules: legacy.originRules,
			channel: 'newsletter',
			status: 'active',
			securityGeneration: 4,
			disabledAt: null,
			updatedAt: new Date('2026-01-01T00:00:00Z')
		};
		const before = { ...row };
		const limit = vi.fn(async () => [row]);
		const readWhere = vi.fn((condition: SQL) => {
			void condition;
			return { limit };
		});
		const writeWhere = vi.fn();
		const values = vi.fn(async (event: unknown) => {
			void event;
		});
		const returning = vi.fn(async () => [{ id: row.id }]);
		const set = vi.fn((changes) => {
			writeWhere.mockImplementation(() => ({
				returning: async () => {
					const result = await returning();
					if (result.length) row = { ...row, ...changes };
					return result;
				}
			}));
			return { where: writeWhere };
		});
		const db = {
			select: vi.fn(() => ({ from: () => ({ where: readWhere }) })),
			update: vi.fn(() => ({ set })),
			insert: vi.fn(() => ({ values })),
			transaction: vi.fn(async (callback) => callback(db))
		};
		const auth = authorization();
		const admin = createConversationEmbedsRepository(db as unknown as OrganizationDb, auth);
		const input = {
			organizationId: 'org',
			conversationId: 'conversation',
			placementId: row.id,
			expectedUpdatedAt: row.updatedAt
		};
		return { admin, db, before, input, auth, limit, set, values, returning, readWhere, writeWhere };
	};

	it.each([
		{ sourceId: null, originRules: ['https://example.test'] },
		{ sourceId: 'source', originRules: null },
		{ sourceId: 'source', originRules: [] },
		{ sourceId: 'source', originRules: ['https://*.example.test'] }
	])(
		'allows only restrictive status changes for incomplete legacy configuration %j',
		async (legacy) => {
			const f = fixture(legacy);
			await expect(
				f.admin.setPlacementStatus({ ...f.input, status: 'active' })
			).rejects.toMatchObject({ code: 'legacy-placement' });
			const after = await f.admin.setPlacementStatus({ ...f.input, status: 'disabled' });
			expect(f.auth.requireConversationPermission).toHaveBeenCalledWith('org', 'conversation', {
				conversation: ['publish']
			});
			expect(after).toEqual({
				...f.before,
				status: 'disabled',
				disabledAt: after.updatedAt,
				updatedAt: after.updatedAt,
				updatedByUserId: 'embed-admin'
			});
			expect(f.set).toHaveBeenCalledExactlyOnceWith({
				status: 'disabled',
				disabledAt: after.updatedAt,
				updatedAt: after.updatedAt,
				updatedByUserId: 'embed-admin'
			});
			const sql = new PgDialect().sqlToQuery(f.writeWhere.mock.calls[0][0]);
			expect(sql.params).toEqual([
				'org',
				'conversation',
				f.input.placementId,
				String(f.input.expectedUpdatedAt.getTime())
			]);
			expect(f.values).toHaveBeenCalledTimes(1);
			expect(f.values.mock.calls[0][0]).toMatchObject({
				eventType: 'conversation.embed-placement.status-updated',
				data: { embedPlacement: { statusBefore: 'active', statusAfter: 'disabled' } }
			});
			await f.admin.setPlacementStatus({
				...f.input,
				expectedUpdatedAt: after.updatedAt,
				status: 'disabled'
			});
			expect(f.values).toHaveBeenCalledTimes(1);
		}
	);

	it('rejects unauthorized, missing/foreign, stale and lost-race disablement without an event', async () => {
		const f = fixture({ sourceId: null, originRules: null });
		vi.mocked(f.auth.requireConversationPermission).mockRejectedValueOnce(new Error('denied'));
		await expect(f.admin.setPlacementStatus({ ...f.input, status: 'disabled' })).rejects.toThrow(
			'denied'
		);
		expect(f.db.select).not.toHaveBeenCalled();
		f.limit.mockResolvedValueOnce([]);
		await expect(
			f.admin.setPlacementStatus({ ...f.input, organizationId: 'foreign', status: 'disabled' })
		).rejects.toMatchObject({ code: 'placement-not-found' });
		expect(new PgDialect().sqlToQuery(f.readWhere.mock.calls[0][0]).params).toEqual([
			'foreign',
			'conversation',
			f.input.placementId
		]);
		await expect(
			f.admin.setPlacementStatus({ ...f.input, expectedUpdatedAt: new Date(0), status: 'disabled' })
		).rejects.toMatchObject({ code: 'stale' });
		expect(f.db.transaction).not.toHaveBeenCalled();
		f.returning.mockResolvedValueOnce([]);
		await expect(
			f.admin.setPlacementStatus({ ...f.input, status: 'disabled' })
		).rejects.toMatchObject({ code: 'stale' });
		expect(f.values).not.toHaveBeenCalled();
	});

	it.each(['rotateLocator', 'advanceSecurityGeneration'] as const)(
		'allows restrictive %s without rewriting legacy configuration',
		async (method) => {
			const f = fixture({ sourceId: null, originRules: null });
			vi.mocked(f.auth.requireConversationPermission).mockRejectedValueOnce(new Error('denied'));
			await expect(f.admin[method](f.input)).rejects.toThrow('denied');
			expect(f.db.select).not.toHaveBeenCalled();
			f.limit.mockResolvedValueOnce([]);
			await expect(
				f.admin[method]({ ...f.input, organizationId: 'foreign' })
			).rejects.toMatchObject({ code: 'placement-not-found' });
			await expect(
				f.admin[method]({ ...f.input, expectedUpdatedAt: new Date(0) })
			).rejects.toMatchObject({ code: 'stale' });
			expect(f.db.transaction).not.toHaveBeenCalled();
			f.returning.mockResolvedValueOnce([]);
			await expect(f.admin[method](f.input)).rejects.toMatchObject({ code: 'stale' });
			expect(f.values).not.toHaveBeenCalled();
			const after = await f.admin[method](f.input);
			expect(after).toEqual({
				...f.before,
				securityGeneration: 5,
				updatedAt: after.updatedAt,
				updatedByUserId: 'embed-admin',
				locator: method === 'rotateLocator' ? after.locator : f.before.locator
			});
			if (method === 'rotateLocator') expect(after.locator).not.toBe(f.before.locator);
			expect(f.values).toHaveBeenCalledTimes(1);
			expect(f.values.mock.calls[0][0]).toMatchObject({
				eventType:
					method === 'rotateLocator'
						? 'conversation.embed-placement.locator-rotated'
						: 'conversation.embed-placement.security-generation-advanced'
			});
		}
	);
});

describe.skipIf(!database)('conversation embed repositories', () => {
	it.each(['missing', 'disabled'])(
		'uses standalone exact authorization with %s organization policy',
		async (policy) => {
			await inRollbackTransaction(async (transaction, organizationId, otherOrganizationId) => {
				const admin = createConversationEmbedsRepository(transaction, authorization());
				if (policy === 'disabled')
					await admin.updatePolicy({ organizationId, mode: 'disabled', expectedUpdatedAt: null });
				await transaction.insert(organizationSources).values({
					organizationId,
					id: 'source-standalone',
					name: 'Publisher',
					slug: 'publisher'
				});
				const runtime = createParticipantConversationEmbedsRepository(transaction);
				await expect(
					runtime.resolvePlacement({
						organizationId,
						conversationId: 'conversation-main',
						locator: 'not-created-locator',
						origin: 'https://example.test'
					})
				).rejects.toMatchObject({ code: 'not-found' });
				const placement = await admin.createPlacement({
					organizationId,
					conversationId: 'conversation-main',
					name: '',
					sourceId: 'source-standalone',
					originRules: ['example.test']
				});
				await expect(
					runtime.resolvePlacement({
						organizationId,
						conversationId: placement.conversationId,
						locator: placement.locator,
						origin: 'https://example.test'
					})
				).resolves.toMatchObject({
					frameAncestors: 'https://example.test',
					sourceId: 'source-standalone',
					hostIdentityEligible: false
				});
				await expect(
					runtime.resolvePlacement({
						organizationId,
						conversationId: placement.conversationId,
						locator: placement.locator,
						origin: 'https://www.example.test'
					})
				).rejects.toMatchObject({ code: 'origin-not-allowed' });
				await expect(
					runtime.resolvePlacement({
						organizationId: otherOrganizationId,
						conversationId: placement.conversationId,
						locator: placement.locator,
						origin: 'https://example.test'
					})
				).rejects.toMatchObject({ code: 'not-found' });
				await admin.setPlacementStatus({
					organizationId,
					conversationId: placement.conversationId,
					placementId: placement.id,
					expectedUpdatedAt: placement.updatedAt,
					status: 'disabled'
				});
				await expect(
					runtime.resolvePlacement({
						organizationId,
						conversationId: placement.conversationId,
						locator: placement.locator,
						origin: 'https://example.test'
					})
				).rejects.toMatchObject({ code: 'not-found' });
			});
		}
	);
	it('creates repeated blank descriptions with independent locators, preserving source and authorization mode on edits', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const { admin } = await configure(transaction, organizationId);
			const input = {
				organizationId,
				conversationId: 'conversation-main',
				name: '  ',
				sourceId: 'source-main',
				originRules: ['example.test']
			};
			const first = await admin.createPlacement(input);
			const second = await admin.createPlacement(input);
			expect(first).toMatchObject({
				name: '',
				authorizationMode: 'conversation',
				hostId: null,
				sourceId: 'source-main'
			});
			expect(second.name).toBe('');
			expect(second.locator).not.toBe(first.locator);
			const updated = await admin.updatePlacement({
				...input,
				name: 'Optional description',
				placementId: first.id,
				expectedUpdatedAt: first.updatedAt
			});
			expect(updated).toMatchObject({
				locator: first.locator,
				sourceId: first.sourceId,
				authorizationMode: 'conversation',
				hostId: null
			});
			await expect(
				admin.updatePlacement({
					...input,
					hostId: 'spoofed',
					placementId: updated.id,
					expectedUpdatedAt: updated.updatedAt
				})
			).rejects.toMatchObject({ code: 'invalid-host' });
		});
	});

	it('does not convert or broaden inherited authorization on legacy edits', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const { admin, placement } = await configure(transaction, organizationId);
			const input = {
				...placement,
				placementId: placement.id,
				expectedUpdatedAt: placement.updatedAt,
				name: ''
			};
			await expect(admin.updatePlacement({ ...input, hostId: null })).rejects.toMatchObject({
				code: 'legacy-placement'
			});
			await expect(
				admin.updatePlacement({ ...input, originRules: ['https://other.example.test'] })
			).rejects.toMatchObject({ code: 'legacy-placement' });
			const updated = await admin.updatePlacement(input);
			expect(updated).toMatchObject({
				name: '',
				authorizationMode: 'legacy',
				hostId: placement.hostId,
				originRules: placement.originRules,
				sourceId: placement.sourceId,
				locator: placement.locator
			});
		});
	});
	it('requires active tenant sources and exact domains even on disabled saves, preserving locator and provenance on edits', async () => {
		await inRollbackTransaction(async (transaction, organizationId, otherOrganizationId) => {
			const { admin, placement } = await configure(transaction, organizationId);
			await transaction.insert(organizationSources).values([
				{
					organizationId,
					id: 'disabled-source',
					name: 'Disabled',
					slug: 'disabled',
					status: 'disabled'
				},
				{
					organizationId: otherOrganizationId,
					id: 'foreign-source',
					name: 'Foreign',
					slug: 'foreign'
				}
			]);
			for (const sourceId of [null, '', 'missing', 'disabled-source', 'foreign-source']) {
				await expect(
					admin.createPlacement({
						organizationId,
						conversationId: 'conversation-main',
						name: 'Rejected',
						sourceId,
						originRules: ['example.test'],
						status: 'disabled'
					})
				).rejects.toMatchObject({ code: 'source-not-found' });
				await expect(
					admin.updatePlacement({
						...placement,
						placementId: placement.id,
						expectedUpdatedAt: placement.updatedAt,
						sourceId
					})
				).rejects.toMatchObject({ code: 'source-not-found' });
			}
			for (const originRules of [null, [], ['https://*.example.test'], ['http://example.test']]) {
				await expect(
					admin.createPlacement({
						organizationId,
						conversationId: 'conversation-main',
						name: 'Rejected',
						sourceId: 'source-main',
						originRules
					})
				).rejects.toMatchObject({ code: 'invalid-origin-policy' });
				await expect(
					admin.updatePlacement({
						...placement,
						placementId: placement.id,
						expectedUpdatedAt: placement.updatedAt,
						originRules
					})
				).rejects.toMatchObject({ code: 'invalid-origin-policy' });
			}
			const updated = await admin.updatePlacement({
				...placement,
				placementId: placement.id,
				expectedUpdatedAt: placement.updatedAt,
				name: 'Updated description'
			});
			expect(updated).toMatchObject({
				locator: placement.locator,
				sourceId: placement.sourceId,
				channel: placement.channel,
				securityGeneration: placement.securityGeneration
			});
			await expect(
				createParticipantConversationEmbedsRepository(transaction).resolvePlacement({
					organizationId,
					conversationId: placement.conversationId,
					locator: placement.locator,
					origin: 'https://example.test'
				})
			).resolves.toMatchObject({ sourceId: 'source-main', channel: 'homepage' });
		});
	});

	it('keeps legacy missing-source or missing-domain placements read-only without altering restrictions', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const { admin, placement } = await configure(transaction, organizationId);
			for (const legacy of [
				{ sourceId: null, originRules: placement.originRules },
				{ sourceId: placement.sourceId, originRules: null },
				{ sourceId: placement.sourceId, originRules: [] },
				{ sourceId: placement.sourceId, originRules: ['https://*.example.test'] }
			]) {
				await transaction
					.update(conversationEmbedPlacements)
					.set(legacy)
					.where(eq(conversationEmbedPlacements.id, placement.id));
				const before = await admin.getPlacement(
					organizationId,
					placement.conversationId,
					placement.id
				);
				const input = {
					organizationId,
					conversationId: before.conversationId,
					placementId: before.id,
					expectedUpdatedAt: before.updatedAt
				};
				await expect(
					admin.updatePlacement({
						...input,
						name: 'Changed',
						sourceId: 'source-main',
						originRules: ['example.test']
					})
				).rejects.toMatchObject({ code: 'legacy-placement' });
				await expect(
					admin.setPlacementStatus({ ...input, status: 'active' })
				).rejects.toMatchObject({ code: 'legacy-placement' });
				expect(await admin.getPlacement(organizationId, before.conversationId, before.id)).toEqual(
					before
				);
			}
		});
	});

	it.each([
		{ sourceId: null, originRules: ['https://example.test'] },
		{ sourceId: 'source-main', originRules: null },
		{ sourceId: 'source-main', originRules: ['https://*.partner.example.test'] }
	])('revokes a working legacy iframe without changing configuration: %j', async (legacy) => {
		await inRollbackTransaction(async (transaction, organizationId, otherOrganizationId) => {
			const { admin, placement } = await configure(transaction, organizationId);
			await transaction
				.update(conversationEmbedPlacements)
				.set(legacy)
				.where(eq(conversationEmbedPlacements.id, placement.id));
			const before = await admin.getPlacement(
				organizationId,
				placement.conversationId,
				placement.id
			);
			const input = {
				organizationId,
				conversationId: before.conversationId,
				placementId: before.id,
				expectedUpdatedAt: before.updatedAt,
				status: 'disabled' as const
			};
			const runtime = createParticipantConversationEmbedsRepository(transaction);
			const resolveInput = {
				organizationId,
				conversationId: before.conversationId,
				locator: before.locator,
				origin: 'https://poll.partner.example.test'
			};
			if (legacy.sourceId === null) resolveInput.origin = 'https://example.test';
			await expect(runtime.resolvePlacement(resolveInput)).resolves.toMatchObject({
				placementId: before.id
			});
			await expect(
				runtime.resolvePlacement({ ...resolveInput, origin: 'https://attacker.test' })
			).rejects.toMatchObject({ code: 'origin-not-allowed' });
			const eventsBefore = await transaction
				.select()
				.from(organizationEvents)
				.where(eq(organizationEvents.organizationId, organizationId));
			await expect(
				admin.setPlacementStatus({ ...input, expectedUpdatedAt: new Date(0) })
			).rejects.toMatchObject({ code: 'stale' });
			await expect(
				admin.setPlacementStatus({ ...input, organizationId: otherOrganizationId })
			).rejects.toMatchObject({ code: 'placement-not-found' });
			await expect(
				admin.setPlacementStatus({ ...input, conversationId: 'conversation-other' })
			).rejects.toMatchObject({ code: 'placement-not-found' });
			await expect(
				createConversationEmbedsRepository(transaction, authorization(false)).setPlacementStatus(
					input
				)
			).rejects.toThrow('denied');
			const after = await admin.setPlacementStatus(input);
			expect(after).toEqual({
				...before,
				status: 'disabled',
				disabledAt: after.updatedAt,
				updatedAt: after.updatedAt,
				updatedByUserId: 'embed-admin'
			});
			await expect(runtime.resolvePlacement(resolveInput)).rejects.toMatchObject({
				code: 'not-found'
			});
			await expect(
				admin.setPlacementStatus({ ...input, status: 'active', expectedUpdatedAt: after.updatedAt })
			).rejects.toMatchObject({ code: 'legacy-placement' });
			await admin.setPlacementStatus({ ...input, expectedUpdatedAt: after.updatedAt });
			const eventsAfter = await transaction
				.select()
				.from(organizationEvents)
				.where(eq(organizationEvents.organizationId, organizationId));
			const added = eventsAfter.filter(
				(event) => !eventsBefore.some((before) => before.id === event.id)
			);
			expect(added).toHaveLength(1);
			expect(added[0]).toMatchObject({
				eventType: 'conversation.embed-placement.status-updated',
				subjectId: before.id,
				data: { embedPlacement: { statusBefore: 'active', statusAfter: 'disabled' } }
			});
		});
	});

	it('normalizes origins, intersects organization/placement/host rules, and scopes locators', async () => {
		await inRollbackTransaction(async (transaction, organizationId, otherOrganizationId) => {
			const { placement } = await configure(transaction, organizationId);
			expect(placement.channel).toBe('homepage');
			const runtime = createParticipantConversationEmbedsRepository(transaction);
			await expect(
				runtime.resolveFramePolicy({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator
				})
			).resolves.toMatchObject({
				origin: '',
				frameAncestors: 'https://example.test https://poll.partner.example.test',
				sourceSlug: expect.stringMatching(/^embed-/)
			});
			await expect(
				runtime.resolvePlacement({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://EXAMPLE.test:443/'
				})
			).resolves.toMatchObject({
				origin: 'https://example.test',
				frameAncestors: 'https://example.test https://poll.partner.example.test',
				hostIdentityEligible: true,
				sourceId: 'source-main'
			});
			await expect(
				runtime.resolvePlacement({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://poll.partner.example.test'
				})
			).resolves.toMatchObject({ hostIdentityEligible: false });
			await expect(
				runtime.resolvePlacement({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://sibling.example.test'
				})
			).rejects.toMatchObject({ code: 'origin-not-allowed' });
			await expect(
				runtime.resolvePlacement({
					organizationId: otherOrganizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://example.test'
				})
			).rejects.toMatchObject({ code: 'not-found' });
			await expect(
				runtime.resolvePlacement({
					organizationId,
					conversationId: 'conversation-other',
					locator: placement.locator,
					origin: 'https://example.test'
				})
			).rejects.toMatchObject({ code: 'not-found' });

			await transaction.insert(conversationEmbedHosts).values({
				id: 'other-tenant-host',
				organizationId: otherOrganizationId,
				name: 'Other host',
				status: 'active',
				identityMode: 'juno_anonymous',
				createdByUserId: 'other',
				updatedByUserId: 'other'
			});
			await transaction.insert(organizationSources).values({
				id: 'other-tenant-source',
				organizationId: otherOrganizationId,
				name: 'Other source',
				slug: `other-${crypto.randomUUID()}`
			});
			const admin = createConversationEmbedsRepository(transaction, authorization());
			await expect(
				admin.createPlacement({
					organizationId,
					conversationId: 'conversation-main',
					name: 'Wrong host',
					sourceId: 'source-main',
					originRules: ['example.test'],
					hostId: 'other-tenant-host',
					status: 'disabled'
				})
			).rejects.toMatchObject({ code: 'invalid-host' });
			await expect(
				admin.createPlacement({
					organizationId,
					conversationId: 'conversation-main',
					name: 'Wrong source',
					originRules: ['example.test'],
					sourceId: 'other-tenant-source',
					status: 'disabled'
				})
			).rejects.toMatchObject({ code: 'source-not-found' });
		});
	});

	it('supports intentional anywhere policy while disabling host identity and rejects private activation', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const admin = createConversationEmbedsRepository(transaction, authorization());
			const policy = await admin.updatePolicy({
				organizationId,
				mode: 'anywhere',
				expectedUpdatedAt: null
			});
			await transaction.insert(organizationSources).values({
				organizationId,
				id: 'source-main',
				name: 'Source',
				slug: `source-${crypto.randomUUID()}`
			});
			const placement = await admin.createPlacement({
				organizationId,
				conversationId: 'conversation-main',
				name: 'Anywhere',
				sourceId: 'source-main',
				originRules: ['unrelated.test']
			});
			const resolved = await createParticipantConversationEmbedsRepository(
				transaction
			).resolvePlacement({
				organizationId,
				conversationId: 'conversation-main',
				locator: placement.locator,
				origin: 'https://unrelated.test'
			});
			expect(resolved).toMatchObject({
				frameAncestors: 'https://unrelated.test',
				hostIdentityEligible: false
			});
			await admin.updatePolicy({
				organizationId,
				mode: 'disabled',
				expectedUpdatedAt: policy.updatedAt
			});
			await expect(
				createParticipantConversationEmbedsRepository(transaction).resolveFramePolicy({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator
				})
			).resolves.toMatchObject({ frameAncestors: 'https://unrelated.test' });
			await expect(
				admin.createPlacement({
					organizationId,
					conversationId: 'conversation-private',
					name: 'Private active',
					sourceId: 'source-main',
					originRules: ['example.test']
				})
			).rejects.toMatchObject({ code: 'not-public' });
			await expect(
				admin.updatePolicy({ organizationId, mode: 'disabled', expectedUpdatedAt: new Date(0) })
			).rejects.toMatchObject({ code: 'stale' });
			expect(policy.mode).toBe('anywhere');
		});
	});

	it('applies disablement immediately and writes safe permanent events atomically', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const { admin, placement } = await configure(transaction, organizationId);
			const runtime = createParticipantConversationEmbedsRepository(transaction);
			await admin.setPlacementStatus({
				organizationId,
				conversationId: 'conversation-main',
				placementId: placement.id,
				status: 'disabled',
				expectedUpdatedAt: placement.updatedAt
			});
			await expect(
				admin.setPlacementStatus({
					organizationId,
					conversationId: 'conversation-main',
					placementId: placement.id,
					status: 'active',
					expectedUpdatedAt: placement.updatedAt
				})
			).rejects.toMatchObject({ code: 'stale' });
			await expect(
				runtime.resolvePlacement({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://example.test'
				})
			).rejects.toMatchObject({ code: 'not-found' });
			const events = await transaction
				.select()
				.from(organizationEvents)
				.where(eq(organizationEvents.organizationId, organizationId));
			expect(events.length).toBeGreaterThanOrEqual(3);
			await expect(
				admin.createPlacement({
					organizationId,
					conversationId: 'conversation-main',
					name: 'Homepage',
					sourceId: 'missing-source',
					originRules: ['example.test']
				})
			).rejects.toMatchObject({ code: 'source-not-found' });
			const afterFailedMutation = await transaction
				.select()
				.from(organizationEvents)
				.where(eq(organizationEvents.organizationId, organizationId));
			expect(afterFailedMutation).toHaveLength(events.length);
			for (const event of events) {
				expect(event.visibility).toBe('private');
				expect(event.retentionClass).toBe('permanent');
				expect(JSON.stringify(event.data)).not.toMatch(/locator|credential|externalSubject/i);
			}
		});
	});

	it('binds hashed resume credentials to origin, placement, generation, and expiry', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const { admin, placement } = await configure(transaction, organizationId);
			const participantId = `participant_${crypto.randomUUID()}`;
			await transaction
				.insert(participants)
				.values({ id: participantId, organizationId, status: 'anonymous' });
			const runtime = createParticipantConversationEmbedsRepository(transaction);
			const now = new Date('2030-01-01T00:00:00Z');
			const issued = await runtime.issueResumeCredential({
				organizationId,
				conversationId: 'conversation-main',
				locator: placement.locator,
				origin: 'https://example.test',
				participantId,
				ttlMs: 120_000,
				now
			});
			const [stored] = await transaction
				.select()
				.from(conversationEmbedResumeCredentials)
				.where(eq(conversationEmbedResumeCredentials.placementId, placement.id));
			expect(stored.credentialHash).toMatch(/^[0-9a-f]{64}$/);
			expect(JSON.stringify(stored)).not.toContain(issued.credential);
			await expect(
				runtime.redeemResumeCredential({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://poll.partner.example.test',
					credential: issued.credential,
					now
				})
			).rejects.toMatchObject({ code: 'credential-invalid' });
			const otherPlacement = await admin.createPlacement({
				organizationId,
				conversationId: 'conversation-main',
				name: 'Other placement',
				sourceId: 'source-main',
				originRules: ['https://example.test']
			});
			await expect(
				runtime.redeemResumeCredential({
					organizationId,
					conversationId: 'conversation-main',
					locator: otherPlacement.locator,
					origin: 'https://example.test',
					credential: issued.credential,
					now
				})
			).rejects.toMatchObject({ code: 'credential-invalid' });
			await expect(
				runtime.redeemResumeCredential({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://example.test',
					credential: issued.credential,
					now: new Date(now.getTime() + 120_001)
				})
			).rejects.toMatchObject({ code: 'credential-invalid' });
			const renewed = await runtime.redeemResumeCredential({
				organizationId,
				conversationId: 'conversation-main',
				locator: placement.locator,
				origin: 'https://example.test',
				credential: issued.credential,
				now: new Date(now.getTime() + 30_000),
				renewBeforeMs: 100_000
			});
			expect(renewed).toMatchObject({ participantId });
			expect(renewed.renewal?.credential).toBeTruthy();
			const revocable = await runtime.issueResumeCredential({
				organizationId,
				conversationId: 'conversation-main',
				locator: placement.locator,
				origin: 'https://example.test',
				participantId,
				now
			});
			await expect(
				runtime.revokeResumeCredential({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://example.test',
					credential: revocable.credential,
					now
				})
			).resolves.toBe(true);
			await expect(
				runtime.redeemResumeCredential({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://example.test',
					credential: revocable.credential,
					now
				})
			).rejects.toMatchObject({ code: 'credential-invalid' });
			const rotated = await admin.advanceSecurityGeneration({
				organizationId,
				conversationId: 'conversation-main',
				placementId: placement.id,
				expectedUpdatedAt: placement.updatedAt
			});
			expect(rotated.securityGeneration).toBe(2);
			await expect(
				runtime.redeemResumeCredential({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://example.test',
					credential: issued.credential,
					now: new Date(now.getTime() + 40_000)
				})
			).rejects.toMatchObject({ code: 'credential-invalid' });
		});
	});

	it('reuses host subjects across placements but isolates host namespaces and stores only HMAC digests', async () => {
		await inRollbackTransaction(async (transaction, organizationId) => {
			const { admin, host, placement } = await configure(transaction, organizationId);
			const second = await createLegacyPlacement(transaction, {
				...legacyValues(),
				organizationId,
				conversationId: 'conversation-other',
				name: 'Second',
				sourceId: 'source-main',
				hostId: host.id,
				originRules: ['https://example.test']
			});
			const secondHost = await admin.createHost({
				organizationId,
				name: 'Separate host',
				identityMode: 'host_provided',
				exactOrigins: ['https://second.example.test']
			});
			const isolatedPlacement = await createLegacyPlacement(transaction, {
				...legacyValues(),
				organizationId,
				conversationId: 'conversation-main',
				name: 'Separate namespace',
				sourceId: 'source-main',
				hostId: secondHost.id,
				originRules: ['https://second.example.test']
			});
			const digester = createHmacExternalSubjectDigester('a'.repeat(32), 7);
			const runtime = createParticipantConversationEmbedsRepository(transaction, digester);
			const firstMapping = await runtime.resolveHostSubject({
				organizationId,
				conversationId: 'conversation-main',
				locator: placement.locator,
				origin: 'https://example.test',
				externalSubject: 'opaque-user-42'
			});
			const reused = await runtime.resolveHostSubject({
				organizationId,
				conversationId: 'conversation-other',
				locator: second.locator,
				origin: 'https://example.test',
				externalSubject: 'opaque-user-42'
			});
			expect(reused.id).toBe(firstMapping.id);
			const isolated = await runtime.resolveHostSubject({
				organizationId,
				conversationId: 'conversation-main',
				locator: isolatedPlacement.locator,
				origin: 'https://second.example.test',
				externalSubject: 'opaque-user-42'
			});
			expect(isolated.id).not.toBe(firstMapping.id);
			const [stored] = await transaction
				.select()
				.from(conversationEmbedHostSubjectMappings)
				.where(
					and(
						eq(conversationEmbedHostSubjectMappings.organizationId, organizationId),
						eq(conversationEmbedHostSubjectMappings.hostId, host.id)
					)
				);
			expect(stored.externalSubjectDigest).toMatch(/^[0-9a-f]{64}$/);
			expect(JSON.stringify(stored)).not.toContain('opaque-user-42');
			await expect(
				runtime.resolveHostSubject({
					organizationId,
					conversationId: 'conversation-main',
					locator: placement.locator,
					origin: 'https://sibling.example.test',
					externalSubject: 'opaque-user-42'
				})
			).rejects.toMatchObject({ code: 'origin-not-allowed' });
		});
	});
});
