import type { Auth } from '$lib/server/auth';
import type { OrganizationRole } from '$lib/server/auth-permissions';
import type { ControlDb } from '$lib/server/db/control/client';
import { member, user } from '$lib/server/db/control/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	participants,
	statements,
	statementModerationAssessments,
	statementTranslations,
	votes
} from '$lib/server/db/organization/schema';
import {
	createOrganizationAuthorization,
	type ConversationAccessLevel
} from '$lib/server/organization-authorization';
import { describe, expect, it, vi } from 'vitest';
import { createOrganizationsRepository } from './organizations';

const organizationId = 'org-metadata';
const conversationId = 'conversation-metadata';
const statementId = 'statement-metadata';
const timestamp = new Date(0);
const statement = {
	id: statementId,
	number: 1,
	participantId: 'participant-fixture',
	body: 'Fixture statement',
	originalLanguage: 'en',
	authorName: 'Provided author',
	authorAvatarUrl: '/fixture-author.png',
	status: 'rejected' as const,
	rejectionComment: 'Fixture reason',
	rejectionType: 'off-topic' as const,
	moderatedByUserId: 'moderator-fixture',
	moderatedAt: timestamp,
	position: 2,
	createdAt: timestamp,
	updatedAt: timestamp
};
const assessment = {
	status: 'complete' as const,
	verdict: 'ok' as const,
	reasons: [],
	confidence: 0.9,
	model: 'fixture',
	error: null,
	assessedAt: timestamp
};
const memberAuthor = {
	userId: 'author-fixture',
	name: 'Member author',
	email: 'author@example.test',
	image: null,
	avatarSeed: null
};
const moderator = { name: 'Fixture moderator', email: 'moderator@example.test', image: null };

type ReadKind = 'detail' | 'list';

// Partial fluent database doubles, as at the existing repository authorization boundary.
// No SQL executor, external services, or identities are created by these fixtures.
const createDatabase = (rowsFor: (table: unknown) => unknown[]) => {
	const from = vi.fn((table: unknown) => {
		const rows = rowsFor(table);
		const result = Object.assign(Promise.resolve(rows), {
			limit: vi.fn().mockResolvedValue(rows),
			orderBy: vi.fn().mockResolvedValue(rows)
		});
		const where = vi.fn(() => result);
		return { where, innerJoin: vi.fn(() => ({ where })), leftJoin: vi.fn(() => ({ where })) };
	});
	return { select: vi.fn(() => ({ from })), from };
};

const setup = (
	kind: ReadKind,
	{
		role = 'participant',
		grant = 'moderator',
		grantedConversationId = conversationId,
		missing = false,
		providedAuthor = false
	}: {
		role?: OrganizationRole;
		grant?: ConversationAccessLevel | null;
		grantedConversationId?: string;
		missing?: boolean;
		providedAuthor?: boolean;
	} = {}
) => {
	const organizationDatabase = createDatabase((table) => {
		if (table === statements) {
			if (missing) return [];
			if (kind === 'detail')
				return [{ ...statement, participantId: providedAuthor ? null : statement.participantId }];
			return [
				{
					id: statement.id,
					number: statement.number,
					body: statement.body,
					authorName: statement.authorName,
					status: statement.status,
					rejectionComment: statement.rejectionComment,
					rejectionType: statement.rejectionType,
					position: statement.position,
					createdAt: statement.createdAt
				}
			];
		}
		if (table === participants) return [{ memberId: 'member-fixture' }];
		if (table === statementModerationAssessments) return [{ statementId, ...assessment }];
		if (table === statementTranslations) return [];
		if (table === votes) return [{ total: 3, agree: '2', disagree: '1', skip: '0' }];
		throw new Error('Unexpected organization table');
	});
	const controlDatabase = createDatabase((table) => {
		if (table === member) return [memberAuthor];
		if (table === user) return [moderator];
		throw new Error('Unexpected control table');
	});
	const getOrganizationRole = vi.fn(async (requestedOrganizationId: string) =>
		requestedOrganizationId === organizationId ? role : null
	);
	const listConversationGrants = vi.fn(async (requestedOrganizationId: string) =>
		requestedOrganizationId === organizationId && grant
			? [{ conversationId: grantedConversationId, accessLevel: grant }]
			: []
	);
	const authorization = createOrganizationAuthorization(
		{ api: {} } as Auth,
		{ id: 'reader-fixture', isAnonymous: false } as NonNullable<App.Locals['user']>,
		new Headers(),
		'/fixture',
		{ listConversationGrants },
		{ getOrganizationRole }
	);
	const has = vi.spyOn(authorization, 'has');
	const hasConversationPermission = vi.spyOn(authorization, 'hasConversationPermission');
	const requireConversationPermission = vi.spyOn(authorization, 'requireConversationPermission');
	const repository = createOrganizationsRepository(
		controlDatabase as unknown as ControlDb,
		organizationDatabase as unknown as OrganizationDb,
		authorization
	);
	const read = (
		requestedOrganizationId = organizationId,
		requestedConversationId = conversationId
	) =>
		kind === 'detail'
			? repository.findStatementById(requestedOrganizationId, requestedConversationId, statementId)
			: repository.listStatements(requestedOrganizationId, requestedConversationId);
	return {
		read,
		organizationDatabase,
		controlDatabase,
		has,
		hasConversationPermission,
		requireConversationPermission
	};
};

for (const kind of ['detail', 'list'] as const) {
	describe(`statement metadata ${kind}`, () => {
		for (const policy of [
			{ label: 'scoped moderator', role: 'participant', grant: 'moderator' },
			{ label: 'owner', role: 'owner', grant: null },
			{ label: 'admin', role: 'admin', grant: null },
			{ label: 'global moderator', role: 'moderator', grant: null }
		] as const) {
			it(`preserves metadata for ${policy.label} through the real central ACL`, async () => {
				const context = setup(kind, policy);
				const result = await context.read();
				const row = Array.isArray(result) ? result[0] : result;
				expect(row).toMatchObject({
					body: statement.body,
					status: statement.status,
					position: statement.position,
					authorName: statement.authorName,
					rejectionComment: statement.rejectionComment,
					rejectionType: statement.rejectionType,
					moderation: assessment
				});
				if (kind === 'detail') {
					expect(row).toMatchObject({
						authorAvatarUrl: statement.authorAvatarUrl,
						moderatedByUserId: statement.moderatedByUserId,
						author: { ...memberAuthor, kind: 'member' },
						moderator,
						translations: [],
						votes: { total: 3, agree: 2, disagree: 1, skip: 0 }
					});
					expect(context.organizationDatabase.from).toHaveBeenCalledWith(participants);
					expect(context.controlDatabase.from).toHaveBeenCalledWith(member);
					expect(context.controlDatabase.from).toHaveBeenCalledWith(user);
				} else expect(context.controlDatabase.select).not.toHaveBeenCalled();
				expect(context.requireConversationPermission).toHaveBeenCalledExactlyOnceWith(
					organizationId,
					conversationId,
					{ statement: ['read'] }
				);
				expect(context.hasConversationPermission.mock.calls).toEqual([
					[organizationId, conversationId, { statement: ['read'] }],
					[organizationId, conversationId, { participantData: ['read'] }]
				]);
				const metadataCheck = context.has.mock.calls.findIndex(
					([, permission]) => 'participantData' in permission
				);
				expect(await context.has.mock.results[metadataCheck].value).toBe(
					policy.role !== 'participant'
				);
			});
		}

		for (const policy of [
			{ label: 'scoped viewer', role: 'participant', grant: 'viewer' },
			{ label: 'global viewer', role: 'viewer', grant: null }
		] as const) {
			it(`redacts ${policy.label} without private participant/member/moderator fetches`, async () => {
				const context = setup(kind, policy);
				const result = await context.read();
				const row = Array.isArray(result) ? result[0] : result;
				expect(row).toMatchObject({
					authorName: null,
					rejectionComment: null,
					rejectionType: null,
					body: statement.body,
					status: statement.status,
					moderation: assessment
				});
				if (kind === 'detail')
					expect(row).toMatchObject({
						authorAvatarUrl: null,
						moderatedByUserId: null,
						author: null,
						moderator: null,
						votes: { total: 3, agree: 2, disagree: 1, skip: 0 },
						translations: []
					});
				expect(context.organizationDatabase.from).not.toHaveBeenCalledWith(participants);
				expect(context.controlDatabase.select).not.toHaveBeenCalled();
				expect(context.requireConversationPermission).toHaveBeenCalledExactlyOnceWith(
					organizationId,
					conversationId,
					{ statement: ['read'] }
				);
				expect(context.hasConversationPermission.mock.calls).toEqual([
					[organizationId, conversationId, { statement: ['read'] }],
					[organizationId, conversationId, { participantData: ['read'] }]
				]);
			});
		}

		for (const deniedCase of [
			'foreign conversation',
			'foreign organization',
			'revoked grant',
			'participant'
		] as const) {
			it(`denies ${deniedCase} before all database queries`, async () => {
				const context = setup(kind, {
					grant: deniedCase === 'revoked grant' || deniedCase === 'participant' ? null : 'moderator'
				});
				const requestedOrg = deniedCase === 'foreign organization' ? 'org-foreign' : organizationId;
				const requestedConversation =
					deniedCase === 'foreign conversation' ? 'conversation-foreign' : conversationId;
				await expect(context.read(requestedOrg, requestedConversation)).rejects.toMatchObject({
					status: 403
				});
				expect(context.requireConversationPermission).toHaveBeenCalledExactlyOnceWith(
					requestedOrg,
					requestedConversation,
					{ statement: ['read'] }
				);
				expect(context.hasConversationPermission.mock.calls).toEqual([
					[requestedOrg, requestedConversation, { statement: ['read'] }]
				]);
				expect(context.organizationDatabase.select).not.toHaveBeenCalled();
				expect(context.controlDatabase.select).not.toHaveBeenCalled();
			});
		}
	});
}

it('returns missing detail before metadata checks and auxiliary queries', async () => {
	const context = setup('detail', { missing: true });
	await expect(context.read()).resolves.toBeUndefined();
	expect(context.organizationDatabase.select).toHaveBeenCalledTimes(1);
	expect(context.organizationDatabase.from).toHaveBeenCalledExactlyOnceWith(statements);
	expect(context.controlDatabase.select).not.toHaveBeenCalled();
	expect(context.hasConversationPermission.mock.calls).toEqual([
		[organizationId, conversationId, { statement: ['read'] }]
	]);
});

it('preserves the provided-author fallback for a scoped moderator', async () => {
	const context = setup('detail', { providedAuthor: true });
	await expect(context.read()).resolves.toMatchObject({
		author: {
			kind: 'provided',
			name: statement.authorName,
			image: statement.authorAvatarUrl,
			email: null
		},
		moderator
	});
	expect(context.organizationDatabase.from).not.toHaveBeenCalledWith(participants);
	expect(context.controlDatabase.from).not.toHaveBeenCalledWith(member);
});
