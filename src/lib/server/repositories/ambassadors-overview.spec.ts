import { readFileSync } from 'node:fs';
import { and, eq, isNull } from 'drizzle-orm';
import type { Auth } from '$lib/server/auth';
import type { ControlDb } from '$lib/server/db/control/client';
import { createOrganizationAuthorization } from '$lib/server/organization-authorization';
import { createOrganizationsRepository } from './organizations';
import { describe, expect, it, vi } from 'vitest';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationAccessGrants,
	conversationCardSubmissions,
	conversationParticipantAttributions,
	conversations,
	organizationSources,
	organizationState,
	participants,
	statements,
	votes
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { createAmbassadorRepository, type AmbassadorDirectory } from './ambassadors';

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
const rollback = new Error('rollback ambassador overview test');

const authorization = (userId: string) =>
	({
		user: { id: userId, isAnonymous: false },
		requireConversationPermission: vi.fn().mockResolvedValue(undefined)
	}) as unknown as OrganizationAuthorization;

const directory = (
	organization: { id: string; name: string; slug: string },
	conversation: { id: string; title: string; slug: string },
	members: Record<string, { id: string; role: string; name: string }>
): AmbassadorDirectory => ({
	findOrganizationBySlug: async (slug) => (slug === organization.slug ? organization : null),
	findConversation: async (organizationId, slug) =>
		organizationId === organization.id && slug === conversation.slug ? conversation : null,
	findMembership: async (_organizationId, userId) =>
		members[userId] ? { id: members[userId].id, role: members[userId].role } : null,
	ensureParticipantMembership: async (_organizationId, userId) => ({
		id: members[userId].id,
		role: members[userId].role
	}),
	findMemberProfile: async (_organizationId, memberId) => {
		const match = Object.values(members).find((member) => member.id === memberId);
		return match ? { id: match.id, name: match.name } : null;
	}
});

describe.skipIf(!database)('ambassador overview metrics', () => {
	it('returns assignment-scoped totals and denies other conversations', async () => {
		if (!database) return;
		await expect(
			database.transaction(async (transaction) => {
				const suffix = crypto.randomUUID();
				const organizationId = `org_ambassador_metrics_${suffix}`;
				const conversationId = `conversation_ambassador_metrics_${suffix}`;
				const otherConversationId = `conversation_ambassador_metrics_other_${suffix}`;
				const otherSourceId = `source_ambassador_metrics_other_${suffix}`;
				const ambassadorParticipant = `participant_ambassador_metrics_a_${suffix}`;
				const otherParticipant = `participant_ambassador_metrics_b_${suffix}`;
				const statementIds = [
					`statement_ambassador_metrics_1_${suffix}`,
					`statement_ambassador_metrics_2_${suffix}`
				];
				await transaction.insert(organizationState).values({ organizationId });
				await transaction.insert(conversations).values([
					{
						id: conversationId,
						organizationId,
						slug: `ambassador-metrics-${suffix}`,
						title: 'Metrics',
						status: 'open',
						voteVersion: 2,
						analysisInputVersion: 2
					},
					{
						id: otherConversationId,
						organizationId,
						slug: `ambassador-metrics-other-${suffix}`,
						title: 'Other',
						status: 'open'
					}
				]);
				await transaction.insert(organizationSources).values({
					id: otherSourceId,
					organizationId,
					name: 'Other source',
					slug: `ambassador-metrics-other-${suffix}`
				});
				await transaction.insert(participants).values([
					{ id: ambassadorParticipant, organizationId, status: 'anonymous' },
					{ id: otherParticipant, organizationId, status: 'anonymous' }
				]);
				const members = {
					'admin-user': { id: 'member-admin', role: 'admin', name: 'Ada' },
					'ambassador-user': { id: 'member-ambassador', role: 'participant', name: 'Pat' }
				};
				const org = { id: organizationId, name: 'Demo', slug: 'demo' };
				const conversation = {
					id: conversationId,
					title: 'Metrics',
					slug: `ambassador-metrics-${suffix}`
				};
				const db = transaction as unknown as OrganizationDb;
				const adminRepository = createAmbassadorRepository(
					db,
					authorization('admin-user'),
					directory(org, conversation, members)
				);
				const created = await adminRepository.createInvitation(organizationId, conversationId);
				const ambassadorRepository = createAmbassadorRepository(
					db,
					authorization('ambassador-user'),
					directory(org, conversation, members)
				);
				const accepted = await ambassadorRepository.acceptInvitation({
					organizationSlug: 'demo',
					conversationSlug: conversation.slug,
					token: created.token
				});

				await transaction.insert(conversationParticipantAttributions).values([
					{
						organizationId,
						conversationId,
						participantId: ambassadorParticipant,
						sourceId: accepted.sourceId,
						participantCreated: true
					},
					{
						organizationId,
						conversationId,
						participantId: otherParticipant,
						sourceId: otherSourceId,
						participantCreated: true
					}
				]);
				await transaction.insert(statements).values([
					{
						id: statementIds[0],
						organizationId,
						conversationId,
						participantId: ambassadorParticipant,
						sourceId: accepted.sourceId,
						body: 'Ambassador statement',
						status: 'published'
					},
					{
						id: statementIds[1],
						organizationId,
						conversationId,
						body: 'Seed statement',
						status: 'published'
					}
				]);
				await transaction.insert(votes).values([
					{
						id: `vote_ambassador_metrics_1_${suffix}`,
						organizationId,
						conversationId,
						participantId: ambassadorParticipant,
						statementId: statementIds[1],
						value: 'agree',
						voteVersion: 1,
						idempotencyKey: `vote_ambassador_metrics_1_${suffix}`
					},
					{
						id: `vote_ambassador_metrics_2_${suffix}`,
						organizationId,
						conversationId,
						participantId: otherParticipant,
						statementId: statementIds[1],
						value: 'disagree',
						voteVersion: 2,
						idempotencyKey: `vote_ambassador_metrics_2_${suffix}`
					}
				]);
				await transaction.insert(conversationCardSubmissions).values({
					id: `submission_ambassador_metrics_${suffix}`,
					organizationId,
					conversationId,
					participantId: ambassadorParticipant,
					subjectType: 'statement',
					subjectId: statementIds[1],
					answerFingerprint: 'agree',
					sourceId: accepted.sourceId
				});

				await expect(
					ambassadorRepository.getAssignedOverview(organizationId, conversationId)
				).resolves.toMatchObject({
					source: { id: accepted.sourceId },
					metrics: {
						overall: { participants: 2, validVotes: 2, participantStatements: 1 },
						source: { participants: 1, validVotes: 1, participantStatements: 1 }
					}
				});
				await expect(
					ambassadorRepository.getAssignedOverview(organizationId, otherConversationId)
				).rejects.toMatchObject({ code: 'unavailable' });
				await expect(
					ambassadorRepository.hasActiveAssignment(organizationId, otherConversationId)
				).resolves.toBe(false);
				await expect(
					ambassadorRepository.hasActiveAssignment(organizationId, conversationId)
				).resolves.toBe(true);

				// Regression: a known persisted active assignment is NOT a viewer grant.
				const currentAuthorization = createOrganizationAuthorization(
					{} as Auth,
					{ id: 'ambassador-user', isAnonymous: false } as NonNullable<App.Locals['user']>,
					new Headers(),
					'/o/demo/admin/conversations',
					{
						listConversationGrants: async (orgId) =>
							transaction
								.select({
									conversationId: conversationAccessGrants.conversationId,
									accessLevel: conversationAccessGrants.accessLevel
								})
								.from(conversationAccessGrants)
								.where(
									and(
										eq(conversationAccessGrants.organizationId, orgId),
										eq(conversationAccessGrants.memberId, members['ambassador-user'].id),
										isNull(conversationAccessGrants.revokedAt)
									)
								)
					},
					{ getOrganizationRole: async () => 'participant' }
				);
				const ordinaryRepository = createOrganizationsRepository(
					{} as ControlDb,
					db,
					currentAuthorization
				);
				await expect(ordinaryRepository.listConversations(organizationId)).resolves.toEqual([]);
				const discoveryDirectory = directory(org, conversation, members);
				const discovery = createAmbassadorRepository(db, currentAuthorization, {
					...discoveryDirectory,
					findMembership: (orgId, userId) =>
						orgId === organizationId
							? discoveryDirectory.findMembership(orgId, userId)
							: Promise.resolve(null)
				});
				await expect(
					discovery.listAssignedConversationSummaries('other-organization')
				).rejects.toMatchObject({ status: 403 });
				const expectedDiscovery = [
					{
						id: conversationId,
						slug: conversation.slug,
						title: 'Metrics',
						status: 'open',
						updatedAt: expect.any(Date),
						destination: `/admin/conversations/${conversation.slug}/ambassador`
					}
				];
				await expect(discovery.listAssignedConversationSummaries(organizationId)).resolves.toEqual(
					expectedDiscovery
				);
				await expect(
					adminRepository.listAssignedConversationSummaries(organizationId)
				).resolves.toEqual([]);
				const outsider = createAmbassadorRepository(
					db,
					authorization('outsider'),
					directory(org, conversation, members)
				);
				await expect(
					outsider.listAssignedConversationSummaries(organizationId)
				).rejects.toMatchObject({ status: 403 });
				await expect(
					currentAuthorization.hasConversationPermission(organizationId, conversationId, {
						conversation: ['readAll']
					})
				).resolves.toBe(false);
				await expect(
					currentAuthorization.hasConversationPermission(organizationId, conversationId, {
						participantData: ['read']
					})
				).resolves.toBe(false);
				await expect(
					currentAuthorization.hasConversationPermission(organizationId, conversationId, {
						analysis: ['run'],
						report: ['edit'],
						flow: ['read']
					})
				).resolves.toBe(false);
				await transaction
					.update(organizationSources)
					.set({ status: 'disabled' })
					.where(eq(organizationSources.id, accepted.sourceId));
				await expect(discovery.listAssignedConversationSummaries(organizationId)).resolves.toEqual(
					expectedDiscovery
				);
				await expect(
					discovery.getAssignedOverview(organizationId, conversationId)
				).resolves.toMatchObject({ source: { status: 'disabled' } });
				await transaction
					.update(organizationSources)
					.set({ status: 'active' })
					.where(eq(organizationSources.id, accepted.sourceId));

				await adminRepository.revokeAssignment(
					organizationId,
					conversationId,
					accepted.assignmentId
				);
				await expect(
					ambassadorRepository.getAssignedOverview(organizationId, conversationId)
				).rejects.toMatchObject({ code: 'unavailable' });
				const [source] = await transaction
					.select({ status: organizationSources.status })
					.from(organizationSources)
					.where(eq(organizationSources.id, accepted.sourceId));
				expect(source.status).toBe('active');
				await expect(discovery.listAssignedConversationSummaries(organizationId)).resolves.toEqual(
					[]
				);

				throw rollback;
			})
		).rejects.toBe(rollback);
	});
});
