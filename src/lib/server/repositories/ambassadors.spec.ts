import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationAmbassadorAssignments,
	conversationCardSubmissions,
	conversations,
	organizationEvents,
	organizationMemberAmbassadorSources,
	organizationSources,
	organizationState,
	participants,
	statements,
	voteAbuseIncidents,
	voteInvalidations,
	votes
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import {
	createAmbassadorRepository,
	findAmbassadorScoreboard,
	type AmbassadorDirectory
} from './ambassadors';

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
const rollback = new Error('rollback ambassador repository test');

const authorization = (allow = true, userId = 'admin-user') =>
	({
		user: { id: userId, isAnonymous: false },
		requireConversationPermission: allow
			? vi.fn().mockResolvedValue(undefined)
			: vi.fn().mockRejectedValue(new Error('denied'))
	}) as unknown as OrganizationAuthorization;

const directory = (
	organization: { id: string; name: string; slug: string },
	conversation: { id: string; title: string; slug: string },
	members: Record<string, { id: string; role: string; name: string }>
): AmbassadorDirectory => ({
	findOrganizationBySlug: async (slug) => (slug === organization.slug ? organization : null),
	findConversation: async (organizationId, slug) => {
		if (organizationId !== organization.id) return null;
		if (slug === conversation.slug) return conversation;
		if (slug === 'other-conversation') {
			return { id: `${conversation.id}-other`, title: 'Other', slug };
		}
		return null;
	},
	findMembership: async (_organizationId, userId) =>
		members[userId] ? { id: members[userId].id, role: members[userId].role } : null,
	ensureParticipantMembership: async (_organizationId, userId) => {
		const existing = members[userId];
		if (existing) return { id: existing.id, role: existing.role };
		const created = { id: `member_${userId}`, role: 'participant', name: userId };
		members[userId] = created;
		return { id: created.id, role: created.role };
	},
	findMemberProfile: async (_organizationId, memberId) => {
		const match = Object.values(members).find((member) => member.id === memberId);
		return match ? { id: match.id, name: match.name } : null;
	}
});

const inRollbackTransaction = async (
	callback: (input: {
		database: OrganizationDb;
		organizationId: string;
		conversationId: string;
		organizationSlug: string;
		conversationSlug: string;
	}) => Promise<void>
) => {
	if (!database) return;
	await expect(
		database.transaction(async (transaction) => {
			const suffix = crypto.randomUUID();
			const organizationId = `org_ambassador_repo_${suffix}`;
			const conversationId = `conversation_ambassador_repo_${suffix}`;
			await transaction.insert(organizationState).values({ organizationId });
			await transaction.insert(conversations).values({
				id: conversationId,
				organizationId,
				slug: `ambassador-repo-${suffix}`,
				title: 'Ambassador conversation',
				status: 'open'
			});
			await callback({
				database: transaction as unknown as OrganizationDb,
				organizationId,
				conversationId,
				organizationSlug: 'demo',
				conversationSlug: `ambassador-repo-${suffix}`
			});
			throw rollback;
		})
	).rejects.toBe(rollback);
};

describe.skipIf(!database)('ambassador repository', () => {
	it('creates hashed invitations, lists metadata, and revokes without exposing the token', async () => {
		await inRollbackTransaction(
			async ({ database: transaction, organizationId, conversationId }) => {
				const members = {
					'admin-user': { id: 'member-admin', role: 'admin', name: 'Ada Admin' }
				};
				const auth = authorization();
				const repository = createAmbassadorRepository(
					transaction,
					auth,
					directory(
						{ id: organizationId, name: 'Demo', slug: 'demo' },
						{ id: conversationId, title: 'Ambassador conversation', slug: 'ignored' },
						members
					)
				);
				const created = await repository.createInvitation(organizationId, conversationId);
				expect(created.token).toMatch(/^[0-9a-f]{64}$/);
				const listed = await repository.listInvitations(organizationId, conversationId);
				expect(listed).toEqual([
					expect.objectContaining({
						id: created.invitation.id,
						status: 'active',
						acceptanceCount: 0,
						createdByMemberId: 'member-admin'
					})
				]);
				expect(JSON.stringify(listed)).not.toContain(created.token);
				const revoked = await repository.revokeInvitation(
					organizationId,
					conversationId,
					created.invitation.id
				);
				expect(revoked.status).toBe('revoked');
				expect(auth.requireConversationPermission).toHaveBeenCalledWith(
					organizationId,
					conversationId,
					{
						ambassadorAssignment: ['manage']
					}
				);
				const events = await transaction
					.select({ eventType: organizationEvents.eventType })
					.from(organizationEvents)
					.where(eq(organizationEvents.organizationId, organizationId));
				expect(events.map(({ eventType }) => eventType)).toEqual(
					expect.arrayContaining(['ambassador.invitation.created', 'ambassador.invitation.revoked'])
				);
			}
		);
	});

	it('denies invitation management for unauthorized roles', async () => {
		await inRollbackTransaction(
			async ({ database: transaction, organizationId, conversationId }) => {
				const repository = createAmbassadorRepository(
					transaction,
					authorization(false, 'moderator-user'),
					directory(
						{ id: organizationId, name: 'Demo', slug: 'demo' },
						{ id: conversationId, title: 'Ambassador conversation', slug: 'ignored' },
						{ 'moderator-user': { id: 'member-moderator', role: 'moderator', name: 'Mo' } }
					)
				);
				await expect(repository.createInvitation(organizationId, conversationId)).rejects.toThrow(
					'denied'
				);
				await expect(repository.listInvitations(organizationId, conversationId)).rejects.toThrow(
					'denied'
				);
			}
		);
	});

	it('inspects invitation states without leaking unknown hashes', async () => {
		const now = new Date('2026-08-22T12:00:00.000Z');
		await inRollbackTransaction(
			async ({
				database: transaction,
				organizationId,
				conversationId,
				organizationSlug,
				conversationSlug
			}) => {
				const members = {
					'admin-user': { id: 'member-admin', role: 'admin', name: 'Ada Admin' }
				};
				const repository = createAmbassadorRepository(
					transaction,
					authorization(),
					directory(
						{ id: organizationId, name: 'Demo', slug: organizationSlug },
						{ id: conversationId, title: 'Ambassador conversation', slug: conversationSlug },
						members
					),
					() => now
				);
				const created = await repository.createInvitation(organizationId, conversationId);
				await expect(
					repository.inspectInvitation({
						organizationSlug,
						conversationSlug,
						token: created.token
					})
				).resolves.toMatchObject({
					status: 'active',
					inviterName: 'Ada Admin',
					organization: { name: 'Demo' },
					conversation: { title: 'Ambassador conversation' }
				});
				await expect(
					repository.inspectInvitation({
						organizationSlug,
						conversationSlug,
						token: '0'.repeat(64)
					})
				).resolves.toEqual({ status: 'unknown' });
				await expect(
					repository.inspectInvitation({
						organizationSlug: 'other',
						conversationSlug,
						token: created.token
					})
				).resolves.toEqual({ status: 'unknown' });
				await expect(
					repository.inspectInvitation({
						organizationSlug,
						conversationSlug: 'other-conversation',
						token: created.token
					})
				).resolves.toEqual({ status: 'wrong-conversation' });

				const expiredRepository = createAmbassadorRepository(
					transaction,
					authorization(),
					directory(
						{ id: organizationId, name: 'Demo', slug: organizationSlug },
						{ id: conversationId, title: 'Ambassador conversation', slug: conversationSlug },
						members
					),
					() => new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000)
				);
				await expect(
					expiredRepository.inspectInvitation({
						organizationSlug,
						conversationSlug,
						token: created.token
					})
				).resolves.toEqual({ status: 'expired' });

				await repository.revokeInvitation(organizationId, conversationId, created.invitation.id);
				await expect(
					repository.inspectInvitation({
						organizationSlug,
						conversationSlug,
						token: created.token
					})
				).resolves.toEqual({ status: 'revoked' });
			}
		);
	});

	it('accepts a shared link idempotently, reuses the member source, and scopes overview reads', async () => {
		await inRollbackTransaction(
			async ({
				database: transaction,
				organizationId,
				conversationId,
				organizationSlug,
				conversationSlug
			}) => {
				const members: Record<string, { id: string; role: string; name: string }> = {
					'admin-user': { id: 'member-admin', role: 'admin', name: 'Ada Admin' }
				};
				const org = { id: organizationId, name: 'Demo', slug: organizationSlug };
				const conversation = {
					id: conversationId,
					title: 'Ambassador conversation',
					slug: conversationSlug
				};
				const adminRepository = createAmbassadorRepository(
					transaction,
					authorization(),
					directory(org, conversation, members)
				);
				const created = await adminRepository.createInvitation(organizationId, conversationId);
				const ambassadorAuth = authorization(true, 'ambassador-user');
				const ambassadorRepository = createAmbassadorRepository(
					transaction,
					ambassadorAuth,
					directory(org, conversation, members)
				);
				const first = await ambassadorRepository.acceptInvitation({
					organizationSlug,
					conversationSlug,
					token: created.token
				});
				const second = await ambassadorRepository.acceptInvitation({
					organizationSlug,
					conversationSlug,
					token: created.token
				});
				expect(second).toEqual(first);
				const overview = await ambassadorRepository.getAssignedOverview(
					organizationId,
					conversationId
				);
				expect(overview.assignment.id).toBe(first.assignmentId);
				expect(overview.source.slug).toMatch(/^ada-admin|ambassador-user|ambassador/);
				const [source] = await transaction
					.select({ status: organizationSources.status })
					.from(organizationSources)
					.where(eq(organizationSources.id, first.sourceId));
				expect(source.status).toBe('active');

				const [mapping] = await transaction
					.select()
					.from(organizationMemberAmbassadorSources)
					.where(eq(organizationMemberAmbassadorSources.organizationId, organizationId));
				expect(mapping.sourceId).toBe(first.sourceId);

				await adminRepository.revokeAssignment(organizationId, conversationId, first.assignmentId);
				const [assignment] = await transaction
					.select({ status: conversationAmbassadorAssignments.status })
					.from(conversationAmbassadorAssignments)
					.where(eq(conversationAmbassadorAssignments.id, first.assignmentId));
				expect(assignment.status).toBe('revoked');
				const [sourceAfterRevoke] = await transaction
					.select({ status: organizationSources.status })
					.from(organizationSources)
					.where(eq(organizationSources.id, first.sourceId));
				expect(sourceAfterRevoke.status).toBe('active');
				await expect(
					ambassadorRepository.getAssignedOverview(organizationId, conversationId)
				).rejects.toMatchObject({ code: 'unavailable' });

				const reactivated = await ambassadorRepository.acceptInvitation({
					organizationSlug,
					conversationSlug,
					token: created.token
				});
				expect(reactivated.sourceId).toBe(first.sourceId);
				await expect(
					ambassadorRepository.getAssignedOverview(organizationId, conversationId)
				).resolves.toMatchObject({ assignment: { id: first.assignmentId } });
			}
		);
	});

	it('lets multiple members accept one shared link concurrently and keeps invitation revocation independent', async () => {
		await inRollbackTransaction(
			async ({
				database: transaction,
				organizationId,
				conversationId,
				organizationSlug,
				conversationSlug
			}) => {
				const members: Record<string, { id: string; role: string; name: string }> = {
					'admin-user': { id: 'member-admin', role: 'admin', name: 'Ada Admin' },
					'first-user': { id: 'member-first', role: 'participant', name: 'First' },
					'second-user': { id: 'member-second', role: 'moderator', name: 'Second' }
				};
				const org = { id: organizationId, name: 'Demo', slug: organizationSlug };
				const conversation = {
					id: conversationId,
					title: 'Ambassador conversation',
					slug: conversationSlug
				};
				const adminRepository = createAmbassadorRepository(
					transaction,
					authorization(),
					directory(org, conversation, members)
				);
				const created = await adminRepository.createInvitation(organizationId, conversationId);
				const firstRepository = createAmbassadorRepository(
					transaction,
					authorization(true, 'first-user'),
					directory(org, conversation, members)
				);
				const secondRepository = createAmbassadorRepository(
					transaction,
					authorization(true, 'second-user'),
					directory(org, conversation, members)
				);
				const [first, second] = await Promise.all([
					firstRepository.acceptInvitation({
						organizationSlug,
						conversationSlug,
						token: created.token
					}),
					secondRepository.acceptInvitation({
						organizationSlug,
						conversationSlug,
						token: created.token
					})
				]);
				expect(first.sourceId).not.toBe(second.sourceId);
				expect(first.memberId).toBe('member-first');
				expect(second.memberId).toBe('member-second');
				const listed = await adminRepository.listAssignments(organizationId, conversationId);
				expect(listed).toHaveLength(2);
				expect(listed.map(({ memberName }) => memberName).sort()).toEqual(['First', 'Second']);
				await adminRepository.revokeInvitation(
					organizationId,
					conversationId,
					created.invitation.id
				);
				await expect(
					firstRepository.getAssignedOverview(organizationId, conversationId)
				).resolves.toMatchObject({ assignment: { id: first.assignmentId } });
			}
		);
	});

	it('ranks active ambassadors by valid votes submitted through their source', async () => {
		await inRollbackTransaction(
			async ({
				database: transaction,
				organizationId,
				conversationId,
				organizationSlug,
				conversationSlug
			}) => {
				const members: Record<string, { id: string; role: string; name: string }> = {
					'admin-user': { id: 'member-admin', role: 'admin', name: 'Ada Admin' },
					'bravo-user': { id: 'member-bravo', role: 'participant', name: 'Bravo' },
					'alpha-user': { id: 'member-alpha', role: 'participant', name: 'Alpha' },
					'charlie-user': { id: 'member-charlie', role: 'participant', name: 'Charlie' },
					'delta-user': { id: 'member-delta', role: 'participant', name: 'Delta' }
				};
				const org = { id: organizationId, name: 'Demo', slug: organizationSlug };
				const conversation = {
					id: conversationId,
					title: 'Ambassador conversation',
					slug: conversationSlug
				};
				const adminRepository = createAmbassadorRepository(
					transaction,
					authorization(),
					directory(org, conversation, members)
				);
				const { token } = await adminRepository.createInvitation(organizationId, conversationId);
				const accept = (userId: string) =>
					createAmbassadorRepository(
						transaction,
						authorization(true, userId),
						directory(org, conversation, members)
					).acceptInvitation({ organizationSlug, conversationSlug, token });
				const alpha = await accept('alpha-user');
				const bravo = await accept('bravo-user');
				const charlie = await accept('charlie-user');
				await accept('delta-user');
				await adminRepository.revokeAssignment(
					organizationId,
					conversationId,
					charlie.assignmentId
				);

				const unrelatedSourceId = `source_unrelated_${crypto.randomUUID()}`;
				await transaction.insert(organizationSources).values({
					id: unrelatedSourceId,
					organizationId,
					name: 'Unrelated',
					slug: 'unrelated'
				});
				const statementIds = ['s1', 's2', 's3'].map((key) => `${conversationId}-${key}`);
				await transaction.insert(statements).values(
					statementIds.map((id) => ({
						id,
						organizationId,
						conversationId,
						body: `Statement ${id}`
					}))
				);
				const participantIds = ['p1', 'p2', 'p3', 'p4'].map((key) => `${conversationId}-${key}`);
				await transaction
					.insert(participants)
					.values(
						participantIds.map((id) => ({ id, organizationId, status: 'anonymous' as const }))
					);
				const [p1, p2, p3, p4] = participantIds;
				const [s1, s2, s3] = statementIds;
				const cast = async (participantId: string, statementId: string, sourceId?: string) => {
					const voteId = crypto.randomUUID();
					await transaction.insert(votes).values({
						id: voteId,
						organizationId,
						conversationId,
						participantId,
						statementId,
						value: 'agree',
						idempotencyKey: voteId
					});
					if (sourceId) {
						await transaction.insert(conversationCardSubmissions).values({
							id: crypto.randomUUID(),
							organizationId,
							conversationId,
							participantId,
							subjectType: 'statement',
							subjectId: statementId,
							answerFingerprint: 'agree',
							sourceId
						});
					}
					return voteId;
				};
				// Alpha: three valid votes.
				await cast(p1, s1, alpha.sourceId);
				await cast(p1, s2, alpha.sourceId);
				await cast(p1, s3, alpha.sourceId);
				// Bravo: three votes, one invalidated for rapid voting.
				await cast(p2, s1, bravo.sourceId);
				await cast(p2, s2, bravo.sourceId);
				const invalidated = await cast(p2, s3, bravo.sourceId);
				const incidentId = crypto.randomUUID();
				await transaction.insert(voteAbuseIncidents).values({
					id: incidentId,
					organizationId,
					conversationId,
					participantId: p2,
					kind: 'rapid_voting',
					detectedAt: new Date('2026-08-22T12:00:00.000Z'),
					blockedUntil: new Date('2026-08-22T12:05:00.000Z')
				});
				await transaction.insert(voteInvalidations).values({
					voteId: invalidated,
					organizationId,
					conversationId,
					abuseIncidentId: incidentId,
					reason: 'rapid_voting'
				});
				// Revoked ambassador's votes, an unrelated source, and an unattributed vote never count.
				await cast(p3, s1, charlie.sourceId);
				await cast(p3, s2, charlie.sourceId);
				await cast(p4, s1, unrelatedSourceId);
				await cast(p4, s2);

				const { ranking, scoreboard } = await adminRepository.getScoreboard(
					organizationId,
					conversationId
				);
				expect(scoreboard).toBeNull();
				expect(ranking.map(({ name, votes }) => ({ name, votes }))).toEqual([
					{ name: 'Alpha', votes: 3 },
					{ name: 'Bravo', votes: 2 },
					{ name: 'Delta', votes: 0 }
				]);
				expect(ranking[0].sourceId).toBe(alpha.sourceId);
			}
		);
	});

	it('creates the scoreboard on first save, updates it afterwards, and records events', async () => {
		await inRollbackTransaction(
			async ({ database: transaction, organizationId, conversationId }) => {
				const repository = createAmbassadorRepository(
					transaction,
					authorization(),
					directory(
						{ id: organizationId, name: 'Demo', slug: 'demo' },
						{ id: conversationId, title: 'Ambassador conversation', slug: 'ignored' },
						{ 'admin-user': { id: 'member-admin', role: 'admin', name: 'Ada Admin' } }
					)
				);
				await expect(
					findAmbassadorScoreboard(transaction, organizationId, conversationId)
				).resolves.toBeNull();

				const created = await repository.saveScoreboard(organizationId, conversationId, {
					highlightedCount: 3,
					languages: ['en', 'fr'],
					content: {
						en: { title: '  Top ambassadors ', descriptionMarkdown: '   ' },
						fr: { title: ' ', descriptionMarkdown: null },
						de: { title: 'Rangliste', descriptionMarkdown: 'Hallo' }
					}
				});
				const firstContent = { en: { title: 'Top ambassadors', descriptionMarkdown: null } };
				expect(created).toMatchObject({
					created: true,
					highlightedCount: 3,
					content: firstContent
				});
				await expect(
					findAmbassadorScoreboard(transaction, organizationId, conversationId)
				).resolves.toMatchObject({ id: created.id, highlightedCount: 3, content: firstContent });

				const updated = await repository.saveScoreboard(organizationId, conversationId, {
					highlightedCount: 5,
					languages: ['en', 'fr'],
					content: {
						en: { title: 'Leaders', descriptionMarkdown: '**Thanks**' },
						fr: { title: 'Classement', descriptionMarkdown: '' }
					}
				});
				const secondContent = {
					en: { title: 'Leaders', descriptionMarkdown: '**Thanks**' },
					fr: { title: 'Classement', descriptionMarkdown: null }
				};
				expect(updated).toMatchObject({
					id: created.id,
					created: false,
					highlightedCount: 5,
					content: secondContent
				});
				await expect(
					findAmbassadorScoreboard(transaction, organizationId, conversationId)
				).resolves.toMatchObject({ id: created.id, highlightedCount: 5, content: secondContent });

				const events = await transaction
					.select({
						eventType: organizationEvents.eventType,
						subjectType: organizationEvents.subjectType,
						subjectId: organizationEvents.subjectId,
						actorId: organizationEvents.actorId,
						data: organizationEvents.data
					})
					.from(organizationEvents)
					.where(eq(organizationEvents.organizationId, organizationId));
				const scoreboardEvents = events.filter(
					({ subjectType }) => subjectType === 'ambassador-scoreboard'
				);
				expect(scoreboardEvents.map(({ eventType }) => eventType).sort()).toEqual([
					'ambassador.scoreboard.created',
					'ambassador.scoreboard.updated'
				]);
				expect(
					scoreboardEvents.every(
						({ subjectId, actorId }) => subjectId === created.id && actorId === 'admin-user'
					)
				).toBe(true);
				expect(
					scoreboardEvents.find(({ eventType }) => eventType === 'ambassador.scoreboard.updated')
						?.data
				).toEqual({
					scoreboard: {
						before: { highlightedCount: 3, content: firstContent },
						after: { highlightedCount: 5, content: secondContent }
					}
				});
			}
		);
	});

	it('denies scoreboard reads and saves for unauthorized roles', async () => {
		await inRollbackTransaction(
			async ({ database: transaction, organizationId, conversationId }) => {
				const repository = createAmbassadorRepository(
					transaction,
					authorization(false, 'moderator-user'),
					directory(
						{ id: organizationId, name: 'Demo', slug: 'demo' },
						{ id: conversationId, title: 'Ambassador conversation', slug: 'ignored' },
						{ 'moderator-user': { id: 'member-moderator', role: 'moderator', name: 'Mo' } }
					)
				);
				await expect(repository.getScoreboard(organizationId, conversationId)).rejects.toThrow(
					'denied'
				);
				await expect(
					repository.saveScoreboard(organizationId, conversationId, {
						highlightedCount: 3,
						languages: ['en'],
						content: { en: { title: 'Nope', descriptionMarkdown: null } }
					})
				).rejects.toThrow('denied');
				await expect(
					findAmbassadorScoreboard(transaction, organizationId, conversationId)
				).resolves.toBeNull();
			}
		);
	});
});
