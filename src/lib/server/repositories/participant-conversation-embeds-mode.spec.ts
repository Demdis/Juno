import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationEmbedHostOrigins,
	conversationEmbedHosts,
	conversationEmbedPlacements,
	conversationEmbedPolicies,
	conversations,
	organizationSources
} from '$lib/server/db/organization/schema';
import { describe, expect, it, vi } from 'vitest';
import { createParticipantConversationEmbedsRepository } from './participant-conversation-embeds';

const placement = {
	id: 'iframe',
	organizationId: 'org',
	conversationId: 'conversation',
	locator: 'stable-locator',
	authorizationMode: 'conversation',
	status: 'active',
	hostId: null,
	sourceId: 'source',
	originRules: ['https://example.org', 'https://www.example.org'],
	channel: 'homepage',
	securityGeneration: 1
};

// Query results are supplied independently: production scoping remains in Drizzle predicates.
const databaseFor = (
	overrides: {
		placement?: unknown;
		policy?: unknown;
		source?: unknown;
		host?: unknown;
		conversation?: unknown;
		hostOrigins?: unknown[];
	} = {}
) => {
	const rows = new Map<unknown, unknown[]>([
		[
			conversationEmbedPlacements,
			[overrides.placement === undefined ? placement : overrides.placement].filter(Boolean)
		],
		[
			conversationEmbedPolicies,
			[
				overrides.policy === undefined ? { mode: 'disabled', originRules: [] } : overrides.policy
			].filter(Boolean)
		],
		[
			conversations,
			[
				overrides.conversation === undefined
					? {
							id: 'conversation',
							accessMode: 'public_unlisted',
							authenticationRequired: false,
							status: 'open'
						}
					: overrides.conversation
			].filter(Boolean)
		],
		[
			organizationSources,
			[
				overrides.source === undefined
					? { id: 'source', slug: 'publisher', status: 'active' }
					: overrides.source
			].filter(Boolean)
		],
		[conversationEmbedHosts, [overrides.host].filter(Boolean)],
		[conversationEmbedHostOrigins, overrides.hostOrigins ?? []]
	]);
	return {
		select: vi.fn(() => ({
			from: (table: unknown) => ({
				where: () => ({
					limit: async () => rows.get(table) ?? [],
					then: (resolve: (rows: unknown[]) => unknown) =>
						Promise.resolve(rows.get(table) ?? []).then(resolve)
				})
			})
		}))
	} as unknown as OrganizationDb;
};
const resolve = (database: OrganizationDb, origin = 'https://example.org') =>
	createParticipantConversationEmbedsRepository(database).resolvePlacement({
		organizationId: 'org',
		conversationId: 'conversation',
		locator: 'stable-locator',
		origin
	});

describe('explicit placement authorization mode', () => {
	it.each([null, { mode: 'disabled', originRules: [] }])(
		'authorizes a standalone iframe with absent/disabled organization policy %j',
		async (policy) => {
			await expect(resolve(databaseFor({ policy }))).resolves.toMatchObject({
				sourceId: 'source',
				sourceSlug: 'publisher',
				channel: 'homepage',
				hostId: null,
				hostIdentityEligible: false,
				frameAncestors: 'https://example.org https://www.example.org'
			});
		}
	);
	it.each(['https://other.example.org', 'https://evil.org', 'http://example.org'])(
		'rejects unauthorized standalone origin %s',
		async (origin) => {
			await expect(resolve(databaseFor(), origin)).rejects.toMatchObject({
				code: 'origin-not-allowed'
			});
		}
	);
	it('has no implicit placement when none has been explicitly created', async () => {
		await expect(resolve(databaseFor({ placement: null }))).rejects.toMatchObject({
			code: 'not-found'
		});
	});
	it.each([
		{ authorizationMode: 'unknown' },
		{ hostId: 'spoofed-host' },
		{ sourceId: null },
		{ originRules: null },
		{ originRules: [] },
		{ originRules: ['https://*.example.org'] },
		{ originRules: ['http://localhost'] }
	])('fails closed on malformed standalone configuration %j', async (invalid) => {
		await expect(
			resolve(databaseFor({ placement: { ...placement, ...invalid } }))
		).rejects.toMatchObject({ code: 'not-found' });
	});
	it.each([null, { id: 'source', slug: 'publisher', status: 'disabled' }])(
		'does not bypass source validation %j',
		async (source) => {
			await expect(resolve(databaseFor({ source }))).rejects.toMatchObject({ code: 'not-found' });
		}
	);
	it.each([
		{ accessMode: 'private', authenticationRequired: false, status: 'open' },
		{ accessMode: 'public_unlisted', authenticationRequired: true, status: 'open' },
		{ accessMode: 'public_unlisted', authenticationRequired: false, status: 'draft' }
	])('does not bypass canonical conversation checks %j', async (conversation) => {
		await expect(resolve(databaseFor({ conversation }))).rejects.toMatchObject({
			code: 'not-found'
		});
	});
	it.each([null, { mode: 'disabled', originRules: [] }])(
		'retains legacy organization gate %j',
		async (policy) => {
			await expect(
				resolve(databaseFor({ placement: { ...placement, authorizationMode: 'legacy' }, policy }))
			).rejects.toMatchObject({ code: 'not-found' });
		}
	);
	it('retains exact legacy organization/host intersections and host identity eligibility', async () => {
		const database = databaseFor({
			placement: { ...placement, authorizationMode: 'legacy', hostId: 'host' },
			policy: {
				mode: 'allowlist',
				originRules: ['https://example.org', 'https://www.example.org']
			},
			host: { id: 'host', status: 'active', identityMode: 'host_provided' },
			hostOrigins: [{ origin: 'https://example.org' }]
		});
		await expect(resolve(database)).resolves.toMatchObject({
			hostIdentityEligible: true,
			frameAncestors: 'https://example.org'
		});
		await expect(resolve(database, 'https://www.example.org')).rejects.toMatchObject({
			code: 'origin-not-allowed'
		});
	});
	it('does not activate legacy host identities when a trusted host is disabled', async () => {
		await expect(
			resolve(
				databaseFor({
					placement: { ...placement, authorizationMode: 'legacy', hostId: 'host' },
					policy: { mode: 'anywhere', originRules: [] },
					host: { id: 'host', status: 'disabled', identityMode: 'host_provided' }
				})
			)
		).rejects.toMatchObject({ code: 'not-found' });
	});
});
