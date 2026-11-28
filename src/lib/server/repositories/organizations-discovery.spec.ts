import type { Auth } from '$lib/server/auth';
import type { OrganizationRole } from '$lib/server/auth-permissions';
import type { ControlDb } from '$lib/server/db/control/client';
import { member } from '$lib/server/db/control/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationAmbassadorAssignments,
	conversations,
	organizationSources
} from '$lib/server/db/organization/schema';
import {
	createOrganizationAuthorization,
	type ConversationAccessLevel
} from '$lib/server/organization-authorization';
import { type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';
import { createAmbassadorRepository, type AmbassadorDirectory } from './ambassadors';
import { createOrganizationsRepository } from './organizations';

const organizationId = 'discovery-org';
const conversationId = 'allowed-conversation';
const dialect = new PgDialect();
const compile = (predicate: SQL) => dialect.sqlToQuery(predicate);
const summary = {
	id: conversationId,
	slug: 'allowed / conversation',
	title: 'Assigned conversation',
	status: 'open' as const,
	updatedAt: new Date(0)
};

// Fluent doubles capture real Drizzle ASTs. Rows are canned: this is NOT a SQL executor
// and does not pretend to prove PostgreSQL joins, filtering, or revocation persistence.
const databaseDouble = (results: unknown[][]) => {
	const predicates: SQL[] = [];
	const joins: Array<{ table: unknown; predicate: SQL }> = [];
	const tables: unknown[] = [];
	const orders: SQL[][] = [];
	const limits: number[] = [];
	const select = vi.fn((projection: Record<string, unknown>) => {
		const rows = results[select.mock.calls.length - 1] ?? [];
		const query = Object.assign(Promise.resolve(rows), {
			from: (table: unknown) => {
				tables.push(table);
				return query;
			},
			innerJoin: (table: unknown, predicate: SQL) => {
				joins.push({ table, predicate });
				return query;
			},
			where: (predicate: SQL) => {
				predicates.push(predicate);
				return query;
			},
			orderBy: (...values: SQL[]) => {
				orders.push(values);
				return query;
			},
			limit: (value: number) => {
				limits.push(value);
				return query;
			}
		});
		void projection;
		return query;
	});
	return { select, predicates, joins, tables, orders, limits };
};

const authorizationFor = (
	role: OrganizationRole | null,
	grant: ConversationAccessLevel | null = null
) => {
	const getOrganizationRole = vi.fn(async (id: string) => (id === organizationId ? role : null));
	const listConversationGrants = vi.fn(async (id: string) =>
		id === organizationId && grant ? [{ conversationId, accessLevel: grant }] : []
	);
	const authorization = createOrganizationAuthorization(
		{ api: {} } as Auth,
		{ id: 'reader', isAnonymous: false } as NonNullable<App.Locals['user']>,
		new Headers(),
		'/fixture',
		{ listConversationGrants },
		{ getOrganizationRole }
	);
	return { authorization, getOrganizationRole, listConversationGrants };
};

const overviewSetup = (
	role: OrganizationRole | null,
	grant: ConversationAccessLevel | null = null
) => {
	const organization = databaseDouble([[{ total: 1, draft: 0, open: 1, closed: 0 }], [summary]]);
	const control = databaseDouble([[{ total: 7 }]]);
	const auth = authorizationFor(role, grant);
	const repository = createOrganizationsRepository(
		control as unknown as ControlDb,
		organization as unknown as OrganizationDb,
		auth.authorization
	);
	return { repository, organization, control, ...auth };
};

describe('getOverview discovery scope with actual central ACL', () => {
	it.each(['owner', 'admin'] as const)(
		'%s receives organization totals and authorized member count',
		async (role) => {
			const test = overviewSetup(role);
			await expect(test.repository.getOverview(organizationId)).resolves.toMatchObject({
				scope: 'organization',
				members: 7,
				conversations: 1
			});
			expect(test.listConversationGrants).not.toHaveBeenCalled();
			expect(test.control.tables).toEqual([member]);
			expect(compile(test.control.predicates[0]).params).toEqual([organizationId]);
			for (const predicate of test.organization.predicates) {
				const query = compile(predicate);
				expect(query.sql).toContain('"organization_id" =');
				expect(query.params[0]).toBe(organizationId);
				expect(query.sql).not.toContain('"id" in');
			}
		}
	);

	it.each(['viewer', 'moderator'] as const)(
		'global %s skips the private control-plane count',
		async (role) => {
			const test = overviewSetup(role);
			await expect(test.repository.getOverview(organizationId)).resolves.toMatchObject({
				scope: 'organization',
				members: null
			});
			expect(test.control.select).not.toHaveBeenCalled();
		}
	);

	it.each(['viewer', 'moderator'] as const)(
		'scoped %s binds both queries to trusted organization AND granted IDs',
		async (grant) => {
			const test = overviewSetup('participant', grant);
			await expect(test.repository.getOverview(organizationId)).resolves.toMatchObject({
				scope: 'assigned',
				members: null
			});
			expect(test.listConversationGrants).toHaveBeenCalledExactlyOnceWith(organizationId, 'reader');
			expect(test.organization.predicates).toHaveLength(2);
			for (const predicate of test.organization.predicates) {
				const query = compile(predicate);
				expect(query.sql).toContain('"organization_id" =');
				expect(query.sql).toContain('"id" in');
				expect(query.params.slice(0, 2)).toEqual([organizationId, conversationId]);
			}
			expect(compile(test.organization.predicates[1]).params).toEqual([
				organizationId,
				conversationId,
				'draft',
				'open'
			]);
			expect(test.organization.tables).toEqual([conversations, conversations]);
			expect(test.organization.limits).toEqual([8]);
			expect(test.control.select).not.toHaveBeenCalled();
		}
	);

	it.each(['zero grants', 'revoked grants'])(
		'%s compiles to explicit false, never an unrestricted query',
		async () => {
			const test = overviewSetup('participant');
			await test.repository.getOverview(organizationId);
			for (const predicate of test.organization.predicates) {
				const query = compile(predicate);
				expect(query.sql).toContain('false');
				expect(query.sql).toContain('"organization_id" =');
				expect(query.params[0]).toBe(organizationId);
			}
			expect(test.control.select).not.toHaveBeenCalled();
		}
	);

	it.each([null, 'participant'] as const)(
		'foreign organization fails closed for %s',
		async (role) => {
			const test = overviewSetup(role, 'viewer');
			await expect(test.repository.getOverview('foreign-org')).rejects.toMatchObject({
				status: 403
			});
			expect(test.organization.select).not.toHaveBeenCalled();
			expect(test.control.select).not.toHaveBeenCalled();
		}
	);

	it('a stale grant cannot replace current membership', async () => {
		const test = overviewSetup(null, 'viewer');
		await expect(test.repository.getOverview(organizationId)).rejects.toMatchObject({
			status: 403
		});
		expect(test.organization.select).not.toHaveBeenCalled();
		expect(test.control.select).not.toHaveBeenCalled();
	});
});

describe('actual ambassador assignment discovery boundary', () => {
	const setup = (hasMembership = true, rows = [summary]) => {
		const database = databaseDouble([rows]);
		const auth = authorizationFor('participant');
		const findMembership = vi.fn(async (id: string, userId: string) =>
			hasMembership && id === organizationId && userId === 'reader'
				? { id: 'current-member', role: 'participant' }
				: null
		);
		const directory: AmbassadorDirectory = {
			findMembership,
			findOrganizationBySlug: vi.fn(),
			findConversation: vi.fn(),
			ensureParticipantMembership: vi.fn(),
			findMemberProfile: vi.fn()
		};
		return {
			database,
			findMembership,
			authorization: auth.authorization,
			repository: createAmbassadorRepository(
				database as unknown as OrganizationDb,
				auth.authorization,
				directory
			)
		};
	};

	it('projects only discovery fields with a locally encoded restricted destination', async () => {
		const test = setup();
		const rows = await test.repository.listAssignedConversationSummaries(organizationId);
		expect(rows).toEqual([
			{ ...summary, destination: '/admin/conversations/allowed%20%2F%20conversation/ambassador' }
		]);
		expect(Object.keys(test.database.select.mock.calls[0][0]).sort()).toEqual([
			'id',
			'slug',
			'status',
			'title',
			'updatedAt'
		]);
		expect(test.findMembership).toHaveBeenCalledExactlyOnceWith(organizationId, 'reader');
		expect(test.database.tables).toEqual([conversationAmbassadorAssignments]);
	});

	it('AST proves both organization/id joins, current member and active assignment; disabled sources remain discoverable', async () => {
		const test = setup();
		await test.repository.listAssignedConversationSummaries(organizationId);
		expect(test.database.joins.map(({ table }) => table)).toEqual([
			conversations,
			organizationSources
		]);
		for (const { predicate } of test.database.joins) {
			const query = compile(predicate);
			expect(query.sql.match(/"organization_id"/g)).toHaveLength(2);
			expect(query.sql).toContain('"id" =');
			expect(query.params).toEqual([]);
		}
		expect(compile(test.database.joins[0].predicate).sql).toContain('"conversation_id"');
		expect(compile(test.database.joins[1].predicate).sql).toContain('"source_id"');
		const where = compile(test.database.predicates[0]);
		expect(where.params).toEqual([organizationId, 'current-member', 'active']);
		expect(where.sql).toContain('"organization_id" =');
		expect(where.sql).toContain('"member_id" =');
		expect(where.sql).toContain('"status" =');
		expect(where.sql).not.toContain('"organization_source"');
		expect(test.database.orders[0].map((value) => compile(value).sql)).toEqual([
			expect.stringContaining('"title" asc'),
			expect.stringContaining('"id" asc')
		]);
		// Source status is intentionally absent from projection, joins and predicate.
		for (const { predicate } of test.database.joins)
			expect(compile(predicate).sql).not.toContain('"status"');
	});

	it.each(['revoked', 'foreign', 'unassigned'])(
		'%s assignment returns the database empty result without new detail rights',
		async () => {
			const test = setup(true, []);
			await expect(
				test.repository.listAssignedConversationSummaries(organizationId)
			).resolves.toEqual([]);
			await expect(
				test.authorization.hasConversationPermission(organizationId, conversationId, {
					conversation: ['readAll']
				})
			).resolves.toBe(false);
			await expect(
				test.authorization.has(organizationId, { memberDirectory: ['read'] })
			).resolves.toBe(false);
		}
	);

	it.each([organizationId, 'foreign-org'])(
		'nonmember fails before any query for %s',
		async (id) => {
			const test = setup(false);
			await expect(test.repository.listAssignedConversationSummaries(id)).rejects.toMatchObject({
				status: 403,
				code: 'unavailable'
			});
			expect(test.database.select).not.toHaveBeenCalled();
		}
	);
});
