import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationEmbedHosts,
	conversationEmbedHostSubjectMappings,
	conversationEmbedResumeCredentials,
	conversations,
	organizationEvents,
	organizationSources,
	organizationState,
	participants
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, eq } from 'drizzle-orm';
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
	const placement = await admin.createPlacement({
		organizationId,
		conversationId: 'conversation-main',
		name: 'Homepage',
		hostId: host.id,
		originRules: ['https://example.test', 'https://*.partner.example.test'],
		sourceId: 'source-main',
		channel: ' homepage '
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

describe.skipIf(!database)('conversation embed repositories', () => {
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
					hostId: 'other-tenant-host',
					status: 'disabled'
				})
			).rejects.toMatchObject({ code: 'host-not-found' });
			await expect(
				admin.createPlacement({
					organizationId,
					conversationId: 'conversation-main',
					name: 'Wrong source',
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
			const placement = await admin.createPlacement({
				organizationId,
				conversationId: 'conversation-main',
				name: 'Anywhere'
			});
			const resolved = await createParticipantConversationEmbedsRepository(
				transaction
			).resolvePlacement({
				organizationId,
				conversationId: 'conversation-main',
				locator: placement.locator,
				origin: 'https://unrelated.test'
			});
			expect(resolved).toMatchObject({ frameAncestors: 'https:', hostIdentityEligible: false });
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
			).rejects.toMatchObject({ code: 'not-found' });
			await expect(
				admin.createPlacement({
					organizationId,
					conversationId: 'conversation-private',
					name: 'Private active'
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
			expect(events.length).toBeGreaterThanOrEqual(4);
			await expect(
				admin.createPlacement({
					organizationId,
					conversationId: 'conversation-main',
					name: 'Homepage'
				})
			).rejects.toMatchObject({ code: 'conflict' });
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
				hostId: placement.hostId,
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
			const second = await admin.createPlacement({
				organizationId,
				conversationId: 'conversation-other',
				name: 'Second',
				hostId: host.id,
				originRules: ['https://example.test']
			});
			const secondHost = await admin.createHost({
				organizationId,
				name: 'Separate host',
				identityMode: 'host_provided',
				exactOrigins: ['https://second.example.test']
			});
			const isolatedPlacement = await admin.createPlacement({
				organizationId,
				conversationId: 'conversation-main',
				name: 'Separate namespace',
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
					origin: 'https://poll.partner.example.test',
					externalSubject: 'opaque-user-42'
				})
			).rejects.toMatchObject({ code: 'host-identity-unavailable' });
		});
	});
});
