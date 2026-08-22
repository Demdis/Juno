import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	conversationAmbassadorAssignments,
	conversationAmbassadorInvitationAcceptances,
	conversationAmbassadorInvitations,
	organizationMemberAmbassadorSources
} from './ambassadors.schema';
import { createOrganizationDb } from './client';
import { conversations } from './conversations.schema';
import { organizationSources } from './sources.schema';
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
const suffix = crypto.randomUUID();
const organizationA = `org_ambassador_schema_a_${suffix}`;
const organizationB = `org_ambassador_schema_b_${suffix}`;
const conversationA = `conversation_ambassador_schema_a_${suffix}`;
const conversationB = `conversation_ambassador_schema_b_${suffix}`;
const sourceA = `source_ambassador_schema_a_${suffix}`;
const sourceB = `source_ambassador_schema_b_${suffix}`;
const invitationA = `invitation_ambassador_schema_a_${suffix}`;
const invitationA2 = `invitation_ambassador_schema_a2_${suffix}`;
const invitationB = `invitation_ambassador_schema_b_${suffix}`;
const tokenHashA = 'a'.repeat(64);
const tokenHashA2 = 'b'.repeat(64);
const tokenHashB = 'c'.repeat(64);
const memberOne = `member_ambassador_schema_1_${suffix}`;
const memberTwo = `member_ambassador_schema_2_${suffix}`;
const creatorA = `member_ambassador_schema_creator_a_${suffix}`;

const clean = async () => {
	if (!database) return;
	for (const organizationId of [organizationA, organizationB]) {
		await database
			.delete(conversationAmbassadorAssignments)
			.where(eq(conversationAmbassadorAssignments.organizationId, organizationId));
		await database
			.delete(conversationAmbassadorInvitationAcceptances)
			.where(eq(conversationAmbassadorInvitationAcceptances.organizationId, organizationId));
		await database
			.delete(organizationMemberAmbassadorSources)
			.where(eq(organizationMemberAmbassadorSources.organizationId, organizationId));
		await database
			.delete(conversationAmbassadorInvitations)
			.where(eq(conversationAmbassadorInvitations.organizationId, organizationId));
		await database.delete(conversations).where(eq(conversations.organizationId, organizationId));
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
		.values([{ organizationId: organizationA }, { organizationId: organizationB }]);
	await database.insert(conversations).values([
		{
			id: conversationA,
			organizationId: organizationA,
			slug: `ambassador-a-${suffix}`,
			title: 'Ambassador A',
			status: 'open'
		},
		{
			id: conversationB,
			organizationId: organizationB,
			slug: `ambassador-b-${suffix}`,
			title: 'Ambassador B',
			status: 'open'
		}
	]);
	await database.insert(organizationSources).values([
		{
			id: sourceA,
			organizationId: organizationA,
			name: 'Ambassador A',
			slug: `ambassador-a-${suffix}`
		},
		{
			id: sourceB,
			organizationId: organizationB,
			name: 'Ambassador B',
			slug: `ambassador-b-${suffix}`
		}
	]);
	await database.insert(conversationAmbassadorInvitations).values([
		{
			id: invitationA,
			organizationId: organizationA,
			conversationId: conversationA,
			tokenHash: tokenHashA,
			createdByMemberId: creatorA,
			expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
		},
		{
			id: invitationA2,
			organizationId: organizationA,
			conversationId: conversationA,
			tokenHash: tokenHashA2,
			createdByMemberId: creatorA,
			expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
		},
		{
			id: invitationB,
			organizationId: organizationB,
			conversationId: conversationB,
			tokenHash: tokenHashB,
			createdByMemberId: creatorA,
			expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
		}
	]);
});

afterAll(clean);

describe.skipIf(!database)('ambassador schema', () => {
	it('stores token hashes globally and never accepts raw or cross-tenant tokens', async () => {
		if (!database) return;
		await expect(
			database.insert(conversationAmbassadorInvitations).values({
				id: `invitation_duplicate_hash_${suffix}`,
				organizationId: organizationB,
				conversationId: conversationB,
				tokenHash: tokenHashA,
				createdByMemberId: creatorA,
				expiresAt: new Date()
			})
		).rejects.toThrow();
		await expect(
			database.insert(conversationAmbassadorInvitations).values({
				id: `invitation_raw_token_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				tokenHash: 'not-a-hash',
				createdByMemberId: creatorA,
				expiresAt: new Date()
			})
		).rejects.toThrow();
		await expect(
			database.insert(conversationAmbassadorInvitations).values({
				id: `invitation_cross_tenant_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationB,
				tokenHash: 'd'.repeat(64),
				createdByMemberId: creatorA,
				expiresAt: new Date()
			})
		).rejects.toThrow();
	});

	it('lets many members accept one shared link once per conversation', async () => {
		if (!database) return;
		await database.insert(conversationAmbassadorInvitationAcceptances).values([
			{
				id: `acceptance_1_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				invitationId: invitationA,
				memberId: memberOne
			},
			{
				id: `acceptance_2_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				invitationId: invitationA,
				memberId: memberTwo
			}
		]);
		await expect(
			database.insert(conversationAmbassadorInvitationAcceptances).values({
				id: `acceptance_duplicate_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				invitationId: invitationA2,
				memberId: memberOne
			})
		).rejects.toThrow();
	});

	it('keeps one assignment per member and revokes it without deleting the row', async () => {
		if (!database) return;
		await database.insert(conversationAmbassadorAssignments).values({
			id: `assignment_1_${suffix}`,
			organizationId: organizationA,
			conversationId: conversationA,
			memberId: memberOne,
			sourceId: sourceA,
			invitationId: invitationA,
			invitedByMemberId: creatorA
		});
		await expect(
			database.insert(conversationAmbassadorAssignments).values({
				id: `assignment_duplicate_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				memberId: memberOne,
				sourceId: sourceA,
				invitationId: invitationA2,
				invitedByMemberId: creatorA
			})
		).rejects.toThrow();
		await expect(
			database.insert(conversationAmbassadorAssignments).values({
				id: `assignment_cross_source_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				memberId: memberTwo,
				sourceId: sourceB,
				invitationId: invitationA,
				invitedByMemberId: creatorA
			})
		).rejects.toThrow();

		const revokedAt = new Date();
		await database
			.update(conversationAmbassadorAssignments)
			.set({
				status: 'revoked',
				revokedAt,
				revokedByMemberId: creatorA
			})
			.where(
				and(
					eq(conversationAmbassadorAssignments.organizationId, organizationA),
					eq(conversationAmbassadorAssignments.memberId, memberOne)
				)
			);
		const [assignment] = await database
			.select({
				status: conversationAmbassadorAssignments.status,
				memberId: conversationAmbassadorAssignments.memberId
			})
			.from(conversationAmbassadorAssignments)
			.where(eq(conversationAmbassadorAssignments.id, `assignment_1_${suffix}`));
		expect(assignment).toEqual({ status: 'revoked', memberId: memberOne });
	});

	it('maps one ambassador source to one organization member', async () => {
		if (!database) return;
		await database.insert(organizationMemberAmbassadorSources).values({
			organizationId: organizationA,
			memberId: memberOne,
			sourceId: sourceA
		});
		await expect(
			database.insert(organizationMemberAmbassadorSources).values({
				organizationId: organizationA,
				memberId: memberTwo,
				sourceId: sourceA
			})
		).rejects.toThrow();
		await expect(
			database.insert(organizationMemberAmbassadorSources).values({
				organizationId: organizationA,
				memberId: memberOne,
				sourceId: `source_ambassador_schema_extra_${suffix}`
			})
		).rejects.toThrow();
		await expect(
			database.insert(organizationMemberAmbassadorSources).values({
				organizationId: organizationB,
				memberId: memberOne,
				sourceId: sourceA
			})
		).rejects.toThrow();
	});

	it('rejects an active invitation or assignment that already looks revoked', async () => {
		if (!database) return;
		await expect(
			database.insert(conversationAmbassadorInvitations).values({
				id: `invitation_inconsistent_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				tokenHash: 'e'.repeat(64),
				createdByMemberId: creatorA,
				status: 'active',
				expiresAt: new Date(),
				revokedAt: new Date(),
				revokedByMemberId: creatorA
			})
		).rejects.toThrow();
	});
});
