import {
	AMBASSADOR_INVITATION_TTL_MS,
	createAmbassadorInvitationToken,
	hashAmbassadorInvitationToken
} from '$lib/server/ambassador-token';
import {
	normalizeAmbassadorScoreboardText,
	type AmbassadorScoreboardEntry,
	type LocalizedAmbassadorScoreboardText
} from '$lib/ambassador-scoreboard';
import type { ControlDb } from '$lib/server/db/control/client';
import { member, user } from '$lib/server/db/control/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationAmbassadorAssignments,
	conversationAmbassadorInvitationAcceptances,
	conversationAmbassadorInvitations,
	conversationAmbassadorScoreboards,
	conversationCardSubmissions,
	conversationParticipantAttributions,
	conversations,
	organizationEvents,
	organizationMemberAmbassadorSources,
	organizationSources,
	organizationSourceTags,
	participants,
	statements,
	voteInvalidations,
	votes
} from '$lib/server/db/organization/schema';
import { createOrganizationEventRecord } from '$lib/server/organization-events';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import {
	createAmbassadorOwnSourceReport,
	findAmbassadorOwnSourceReport
} from '$lib/server/repositories/conversation-reports';
import { createParticipantContextRepository } from '$lib/server/repositories/participant-context';
import { sourceSlugBase } from '$lib/server/repositories/organization-sources';
import { and, asc, count, desc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';

export type AmbassadorInvitationStatus = 'active' | 'revoked';
export type AmbassadorAssignmentStatus = 'active' | 'revoked';
export type AmbassadorInvitationInspectionStatus =
	'active' | 'expired' | 'revoked' | 'unknown' | 'wrong-conversation';

export class AmbassadorRepositoryError extends Error {
	constructor(
		readonly status: 400 | 401 | 403 | 404,
		readonly code:
			'not-found' | 'unavailable' | 'unauthenticated' | 'wrong-conversation' | 'expired' | 'revoked'
	) {
		super(code);
	}
}

export type AmbassadorDirectory = {
	findOrganizationBySlug(slug: string): Promise<{ id: string; name: string; slug: string } | null>;
	findConversation(
		organizationId: string,
		slug: string
	): Promise<{ id: string; title: string; slug: string } | null>;
	findMembership(
		organizationId: string,
		userId: string
	): Promise<{ id: string; role: string } | null>;
	ensureParticipantMembership(
		organizationId: string,
		userId: string
	): Promise<{ id: string; role: string }>;
	findMemberProfile(
		organizationId: string,
		memberId: string
	): Promise<{ id: string; name: string } | null>;
};

const isUniqueViolation = (cause: unknown): boolean => {
	if (!cause || typeof cause !== 'object') return false;
	if ('code' in cause && cause.code === '23505') return true;
	return 'cause' in cause && isUniqueViolation(cause.cause);
};

const invitationState = (
	invitation: { status: AmbassadorInvitationStatus; expiresAt: Date },
	now: Date
): Exclude<AmbassadorInvitationInspectionStatus, 'unknown' | 'wrong-conversation'> => {
	if (invitation.status === 'revoked') return 'revoked';
	if (invitation.expiresAt.getTime() <= now.getTime()) return 'expired';
	return 'active';
};

export const createControlAmbassadorDirectory = (
	controlDatabase: ControlDb,
	organizationDatabase: OrganizationDb
): AmbassadorDirectory => {
	const participants = createParticipantContextRepository(controlDatabase);
	return {
		findOrganizationBySlug: (slug) => participants.findOrganizationBySlug(slug),
		async findConversation(organizationId, slug) {
			const [conversation] = await organizationDatabase
				.select({
					id: conversations.id,
					title: conversations.title,
					slug: conversations.slug
				})
				.from(conversations)
				.where(and(eq(conversations.organizationId, organizationId), eq(conversations.slug, slug)))
				.limit(1);
			return conversation ?? null;
		},
		findMembership: (organizationId, userId) => participants.findMembership(organizationId, userId),
		ensureParticipantMembership: (organizationId, userId) =>
			participants.ensureParticipantMembership(organizationId, userId),
		async findMemberProfile(organizationId, memberId) {
			const [profile] = await controlDatabase
				.select({ id: member.id, name: user.name })
				.from(member)
				.innerJoin(user, eq(user.id, member.userId))
				.where(and(eq(member.organizationId, organizationId), eq(member.id, memberId)))
				.limit(1);
			return profile ?? null;
		}
	};
};

const participantKey = sql<string>`coalesce(${participants.mergedIntoId}, ${participants.id})`;

const loadOverviewMetrics = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	sourceId: string
) => {
	const [
		overallParticipants,
		overallVotes,
		overallStatements,
		sourceParticipants,
		sourceVotes,
		sourceStatements
	] = await Promise.all([
		database
			.select({ total: sql<number>`count(distinct ${participantKey})::int` })
			.from(participants)
			.where(
				and(
					eq(participants.organizationId, organizationId),
					or(
						sql`exists (
								select 1 from ${conversationParticipantAttributions}
								where ${conversationParticipantAttributions.organizationId} = ${participants.organizationId}
									and ${conversationParticipantAttributions.conversationId} = ${conversationId}
									and ${conversationParticipantAttributions.participantId} = ${participants.id}
							)`,
						sql`exists (
								select 1 from ${votes}
								left join ${voteInvalidations}
									on ${voteInvalidations.organizationId} = ${votes.organizationId}
									and ${voteInvalidations.conversationId} = ${votes.conversationId}
									and ${voteInvalidations.voteId} = ${votes.id}
								where ${votes.organizationId} = ${participants.organizationId}
									and ${votes.conversationId} = ${conversationId}
									and ${votes.participantId} = ${participants.id}
									and ${voteInvalidations.voteId} is null
							)`,
						sql`exists (
								select 1 from ${statements}
								where ${statements.organizationId} = ${participants.organizationId}
									and ${statements.conversationId} = ${conversationId}
									and ${statements.participantId} = ${participants.id}
							)`
					)
				)
			)
			.then((rows) => Number(rows[0]?.total ?? 0)),
		database
			.select({ total: count() })
			.from(votes)
			.leftJoin(
				voteInvalidations,
				and(
					eq(voteInvalidations.organizationId, votes.organizationId),
					eq(voteInvalidations.conversationId, votes.conversationId),
					eq(voteInvalidations.voteId, votes.id)
				)
			)
			.where(
				and(
					eq(votes.organizationId, organizationId),
					eq(votes.conversationId, conversationId),
					isNull(voteInvalidations.voteId)
				)
			)
			.then((rows) => Number(rows[0]?.total ?? 0)),
		database
			.select({ total: count() })
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId),
					isNotNull(statements.participantId)
				)
			)
			.then((rows) => Number(rows[0]?.total ?? 0)),
		database
			.select({ total: sql<number>`count(distinct ${participantKey})::int` })
			.from(conversationParticipantAttributions)
			.innerJoin(
				participants,
				and(
					eq(participants.organizationId, conversationParticipantAttributions.organizationId),
					eq(participants.id, conversationParticipantAttributions.participantId)
				)
			)
			.where(
				and(
					eq(conversationParticipantAttributions.organizationId, organizationId),
					eq(conversationParticipantAttributions.conversationId, conversationId),
					eq(conversationParticipantAttributions.sourceId, sourceId)
				)
			)
			.then((rows) => Number(rows[0]?.total ?? 0)),
		database
			.select({ total: count() })
			.from(votes)
			.innerJoin(
				conversationCardSubmissions,
				and(
					eq(conversationCardSubmissions.organizationId, votes.organizationId),
					eq(conversationCardSubmissions.conversationId, votes.conversationId),
					eq(conversationCardSubmissions.participantId, votes.participantId),
					eq(conversationCardSubmissions.subjectType, 'statement'),
					eq(conversationCardSubmissions.subjectId, votes.statementId),
					eq(conversationCardSubmissions.sourceId, sourceId)
				)
			)
			.leftJoin(
				voteInvalidations,
				and(
					eq(voteInvalidations.organizationId, votes.organizationId),
					eq(voteInvalidations.conversationId, votes.conversationId),
					eq(voteInvalidations.voteId, votes.id)
				)
			)
			.where(
				and(
					eq(votes.organizationId, organizationId),
					eq(votes.conversationId, conversationId),
					isNull(voteInvalidations.voteId)
				)
			)
			.then((rows) => Number(rows[0]?.total ?? 0)),
		database
			.select({ total: count() })
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId),
					isNotNull(statements.participantId),
					eq(statements.sourceId, sourceId)
				)
			)
			.then((rows) => Number(rows[0]?.total ?? 0))
	]);

	return {
		overall: {
			participants: overallParticipants,
			validVotes: overallVotes,
			participantStatements: overallStatements
		},
		source: {
			participants: sourceParticipants,
			validVotes: sourceVotes,
			participantStatements: sourceStatements
		}
	};
};

/** The conversation's scoreboard settings, or null until an admin creates the page. */
export const findAmbassadorScoreboard = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string
) => {
	const [scoreboard] = await database
		.select({
			id: conversationAmbassadorScoreboards.id,
			highlightedCount: conversationAmbassadorScoreboards.highlightedCount,
			content: conversationAmbassadorScoreboards.content,
			updatedAt: conversationAmbassadorScoreboards.updatedAt
		})
		.from(conversationAmbassadorScoreboards)
		.where(
			and(
				eq(conversationAmbassadorScoreboards.organizationId, organizationId),
				eq(conversationAmbassadorScoreboards.conversationId, conversationId)
			)
		)
		.limit(1);
	return scoreboard ?? null;
};

/**
 * Active ambassadors ranked by valid votes cast through their source in this conversation,
 * counted the same way as the ambassador overview's source votes.
 */
export const loadAmbassadorScoreboardRanking = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string
): Promise<AmbassadorScoreboardEntry[]> => {
	const voteCount = sql<number>`count(${votes.id}) filter (where ${voteInvalidations.voteId} is null)::int`;
	const rows = await database
		.select({
			sourceId: organizationSources.id,
			name: organizationSources.name,
			votes: voteCount
		})
		.from(conversationAmbassadorAssignments)
		.innerJoin(
			organizationSources,
			and(
				eq(organizationSources.organizationId, conversationAmbassadorAssignments.organizationId),
				eq(organizationSources.id, conversationAmbassadorAssignments.sourceId)
			)
		)
		.leftJoin(
			conversationCardSubmissions,
			and(
				eq(
					conversationCardSubmissions.organizationId,
					conversationAmbassadorAssignments.organizationId
				),
				eq(
					conversationCardSubmissions.conversationId,
					conversationAmbassadorAssignments.conversationId
				),
				eq(conversationCardSubmissions.sourceId, conversationAmbassadorAssignments.sourceId),
				eq(conversationCardSubmissions.subjectType, 'statement')
			)
		)
		.leftJoin(
			votes,
			and(
				eq(votes.organizationId, conversationCardSubmissions.organizationId),
				eq(votes.conversationId, conversationCardSubmissions.conversationId),
				eq(votes.participantId, conversationCardSubmissions.participantId),
				eq(votes.statementId, conversationCardSubmissions.subjectId)
			)
		)
		.leftJoin(
			voteInvalidations,
			and(
				eq(voteInvalidations.organizationId, votes.organizationId),
				eq(voteInvalidations.conversationId, votes.conversationId),
				eq(voteInvalidations.voteId, votes.id)
			)
		)
		.where(
			and(
				eq(conversationAmbassadorAssignments.organizationId, organizationId),
				eq(conversationAmbassadorAssignments.conversationId, conversationId),
				eq(conversationAmbassadorAssignments.status, 'active')
			)
		)
		.groupBy(organizationSources.id, organizationSources.name)
		.orderBy(desc(voteCount), asc(organizationSources.name), asc(organizationSources.id));
	return rows.map((row) => ({ ...row, votes: Number(row.votes) }));
};

export const createAmbassadorRepository = (
	database: OrganizationDb,
	authorization: OrganizationAuthorization,
	directory: AmbassadorDirectory,
	clock: () => Date = () => new Date()
) => {
	const requireManager = (organizationId: string, conversationId: string) =>
		authorization.requireConversationPermission(organizationId, conversationId, {
			ambassadorAssignment: ['manage']
		});

	/** The current user's active assignment in this conversation, with its fixed source. */
	const findActiveAssignment = async (organizationId: string, conversationId: string) => {
		const membership = await directory.findMembership(organizationId, authorization.user.id);
		if (!membership) return null;
		const [row] = await database
			.select({
				id: conversationAmbassadorAssignments.id,
				sourceId: organizationSources.id,
				sourceName: organizationSources.name,
				sourceSlug: organizationSources.slug
			})
			.from(conversationAmbassadorAssignments)
			.innerJoin(
				organizationSources,
				and(
					eq(organizationSources.organizationId, conversationAmbassadorAssignments.organizationId),
					eq(organizationSources.id, conversationAmbassadorAssignments.sourceId)
				)
			)
			.where(
				and(
					eq(conversationAmbassadorAssignments.organizationId, organizationId),
					eq(conversationAmbassadorAssignments.conversationId, conversationId),
					eq(conversationAmbassadorAssignments.memberId, membership.id),
					eq(conversationAmbassadorAssignments.status, 'active')
				)
			)
			.limit(1);
		return row
			? { id: row.id, source: { id: row.sourceId, name: row.sourceName, slug: row.sourceSlug } }
			: null;
	};

	const requireCurrentMembership = async (organizationId: string) => {
		const membership = await directory.findMembership(organizationId, authorization.user.id);
		if (!membership) throw new AmbassadorRepositoryError(403, 'unavailable');
		return membership;
	};

	const loadInvitation = async (
		organizationId: string,
		conversationId: string,
		invitationId: string
	) => {
		const [invitation] = await database
			.select()
			.from(conversationAmbassadorInvitations)
			.where(
				and(
					eq(conversationAmbassadorInvitations.organizationId, organizationId),
					eq(conversationAmbassadorInvitations.conversationId, conversationId),
					eq(conversationAmbassadorInvitations.id, invitationId)
				)
			)
			.limit(1);
		return invitation ?? null;
	};

	const listInvitationRows = async (organizationId: string, conversationId: string) => {
		const invitations = await database
			.select({
				id: conversationAmbassadorInvitations.id,
				status: conversationAmbassadorInvitations.status,
				expiresAt: conversationAmbassadorInvitations.expiresAt,
				revokedAt: conversationAmbassadorInvitations.revokedAt,
				createdAt: conversationAmbassadorInvitations.createdAt,
				createdByMemberId: conversationAmbassadorInvitations.createdByMemberId
			})
			.from(conversationAmbassadorInvitations)
			.where(
				and(
					eq(conversationAmbassadorInvitations.organizationId, organizationId),
					eq(conversationAmbassadorInvitations.conversationId, conversationId)
				)
			)
			.orderBy(
				desc(conversationAmbassadorInvitations.createdAt),
				desc(conversationAmbassadorInvitations.id)
			);
		if (invitations.length === 0) return [];
		const counts = await database
			.select({
				invitationId: conversationAmbassadorInvitationAcceptances.invitationId,
				acceptanceCount: count()
			})
			.from(conversationAmbassadorInvitationAcceptances)
			.where(
				and(
					eq(conversationAmbassadorInvitationAcceptances.organizationId, organizationId),
					eq(conversationAmbassadorInvitationAcceptances.conversationId, conversationId),
					inArray(
						conversationAmbassadorInvitationAcceptances.invitationId,
						invitations.map(({ id }) => id)
					)
				)
			)
			.groupBy(conversationAmbassadorInvitationAcceptances.invitationId);
		const countByInvitation = new Map(
			counts.map(({ invitationId, acceptanceCount }) => [invitationId, Number(acceptanceCount)])
		);
		return invitations.map((invitation) => ({
			...invitation,
			acceptanceCount: countByInvitation.get(invitation.id) ?? 0
		}));
	};

	return {
		async listInvitations(organizationId: string, conversationId: string) {
			await requireManager(organizationId, conversationId);
			return listInvitationRows(organizationId, conversationId);
		},

		async createInvitation(organizationId: string, conversationId: string) {
			await requireManager(organizationId, conversationId);
			const membership = await requireCurrentMembership(organizationId);
			const now = clock();
			const token = createAmbassadorInvitationToken();
			const tokenHash = await hashAmbassadorInvitationToken(token);
			const invitationId = crypto.randomUUID();
			const expiresAt = new Date(now.getTime() + AMBASSADOR_INVITATION_TTL_MS);
			await database.transaction(async (transaction) => {
				await transaction.insert(conversationAmbassadorInvitations).values({
					id: invitationId,
					organizationId,
					conversationId,
					tokenHash,
					createdByMemberId: membership.id,
					expiresAt,
					createdAt: now
				});
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId,
						conversationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'ambassador.invitation.created',
						subjectType: 'ambassador-invitation',
						subjectId: invitationId,
						data: {
							invitation: { createdByMemberId: membership.id, expiresAt: expiresAt.toISOString() }
						},
						occurredAt: now
					})
				);
			});
			return {
				token,
				invitation: {
					id: invitationId,
					status: 'active' as const,
					expiresAt,
					revokedAt: null,
					createdAt: now,
					createdByMemberId: membership.id,
					acceptanceCount: 0
				}
			};
		},

		async revokeInvitation(organizationId: string, conversationId: string, invitationId: string) {
			await requireManager(organizationId, conversationId);
			const membership = await requireCurrentMembership(organizationId);
			const invitation = await loadInvitation(organizationId, conversationId, invitationId);
			if (!invitation) throw new AmbassadorRepositoryError(404, 'not-found');
			if (invitation.status === 'revoked') return invitation;
			const now = clock();
			await database.transaction(async (transaction) => {
				const [updated] = await transaction
					.update(conversationAmbassadorInvitations)
					.set({
						status: 'revoked',
						revokedAt: now,
						revokedByMemberId: membership.id
					})
					.where(
						and(
							eq(conversationAmbassadorInvitations.organizationId, organizationId),
							eq(conversationAmbassadorInvitations.conversationId, conversationId),
							eq(conversationAmbassadorInvitations.id, invitationId),
							eq(conversationAmbassadorInvitations.status, 'active')
						)
					)
					.returning();
				if (!updated) return;
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId,
						conversationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'ambassador.invitation.revoked',
						subjectType: 'ambassador-invitation',
						subjectId: invitationId,
						data: {
							invitation: {
								createdByMemberId: invitation.createdByMemberId,
								revokedByMemberId: membership.id
							}
						},
						occurredAt: now
					})
				);
			});
			const revoked = await loadInvitation(organizationId, conversationId, invitationId);
			if (!revoked) throw new AmbassadorRepositoryError(404, 'not-found');
			return revoked;
		},

		async listAssignments(organizationId: string, conversationId: string) {
			await requireManager(organizationId, conversationId);
			const assignments = await database
				.select({
					id: conversationAmbassadorAssignments.id,
					memberId: conversationAmbassadorAssignments.memberId,
					sourceId: conversationAmbassadorAssignments.sourceId,
					sourceName: organizationSources.name,
					sourceSlug: organizationSources.slug,
					status: conversationAmbassadorAssignments.status,
					acceptedAt: conversationAmbassadorAssignments.acceptedAt,
					revokedAt: conversationAmbassadorAssignments.revokedAt
				})
				.from(conversationAmbassadorAssignments)
				.innerJoin(
					organizationSources,
					and(
						eq(
							organizationSources.organizationId,
							conversationAmbassadorAssignments.organizationId
						),
						eq(organizationSources.id, conversationAmbassadorAssignments.sourceId)
					)
				)
				.where(
					and(
						eq(conversationAmbassadorAssignments.organizationId, organizationId),
						eq(conversationAmbassadorAssignments.conversationId, conversationId)
					)
				)
				.orderBy(
					desc(conversationAmbassadorAssignments.acceptedAt),
					desc(conversationAmbassadorAssignments.id)
				);
			const profiles = await Promise.all(
				assignments.map((assignment) =>
					directory.findMemberProfile(organizationId, assignment.memberId)
				)
			);
			return assignments.map((assignment, index) => ({
				...assignment,
				memberName: profiles[index]?.name ?? assignment.memberId
			}));
		},

		async getScoreboard(organizationId: string, conversationId: string) {
			await requireManager(organizationId, conversationId);
			const [scoreboard, ranking] = await Promise.all([
				findAmbassadorScoreboard(database, organizationId, conversationId),
				loadAmbassadorScoreboardRanking(database, organizationId, conversationId)
			]);
			return { scoreboard, ranking };
		},

		/** Creates the scoreboard page on first save; later saves update it. */
		async saveScoreboard(
			organizationId: string,
			conversationId: string,
			input: {
				highlightedCount: number;
				content: LocalizedAmbassadorScoreboardText;
				languages: string[];
			}
		) {
			await requireManager(organizationId, conversationId);
			const now = clock();
			const after = {
				highlightedCount: input.highlightedCount,
				content: normalizeAmbassadorScoreboardText(input.content, input.languages)
			};
			return database.transaction(async (transaction) => {
				const [created] = await transaction
					.insert(conversationAmbassadorScoreboards)
					.values({
						id: crypto.randomUUID(),
						organizationId,
						conversationId,
						...after,
						createdByUserId: authorization.user.id,
						updatedByUserId: authorization.user.id,
						createdAt: now,
						updatedAt: now
					})
					.onConflictDoNothing({
						target: [
							conversationAmbassadorScoreboards.organizationId,
							conversationAmbassadorScoreboards.conversationId
						]
					})
					.returning({ id: conversationAmbassadorScoreboards.id });
				if (created) {
					await transaction.insert(organizationEvents).values(
						createOrganizationEventRecord({
							organizationId,
							conversationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'ambassador.scoreboard.created',
							subjectType: 'ambassador-scoreboard',
							subjectId: created.id,
							data: { scoreboard: after },
							occurredAt: now
						})
					);
					return { id: created.id, created: true, ...after };
				}

				const [before] = await transaction
					.select({
						id: conversationAmbassadorScoreboards.id,
						highlightedCount: conversationAmbassadorScoreboards.highlightedCount,
						content: conversationAmbassadorScoreboards.content
					})
					.from(conversationAmbassadorScoreboards)
					.where(
						and(
							eq(conversationAmbassadorScoreboards.organizationId, organizationId),
							eq(conversationAmbassadorScoreboards.conversationId, conversationId)
						)
					)
					.for('update')
					.limit(1);
				if (!before) throw new AmbassadorRepositoryError(404, 'not-found');
				await transaction
					.update(conversationAmbassadorScoreboards)
					.set({ ...after, updatedByUserId: authorization.user.id, updatedAt: now })
					.where(
						and(
							eq(conversationAmbassadorScoreboards.organizationId, organizationId),
							eq(conversationAmbassadorScoreboards.conversationId, conversationId),
							eq(conversationAmbassadorScoreboards.id, before.id)
						)
					);
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId,
						conversationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'ambassador.scoreboard.updated',
						subjectType: 'ambassador-scoreboard',
						subjectId: before.id,
						data: {
							scoreboard: {
								before: { highlightedCount: before.highlightedCount, content: before.content },
								after
							}
						},
						occurredAt: now
					})
				);
				return { id: before.id, created: false, ...after };
			});
		},

		async revokeAssignment(organizationId: string, conversationId: string, assignmentId: string) {
			await requireManager(organizationId, conversationId);
			const membership = await requireCurrentMembership(organizationId);
			const [assignment] = await database
				.select()
				.from(conversationAmbassadorAssignments)
				.where(
					and(
						eq(conversationAmbassadorAssignments.organizationId, organizationId),
						eq(conversationAmbassadorAssignments.conversationId, conversationId),
						eq(conversationAmbassadorAssignments.id, assignmentId)
					)
				)
				.limit(1);
			if (!assignment) throw new AmbassadorRepositoryError(404, 'not-found');
			if (assignment.status === 'revoked') return assignment;
			const now = clock();
			await database.transaction(async (transaction) => {
				const [updated] = await transaction
					.update(conversationAmbassadorAssignments)
					.set({
						status: 'revoked',
						revokedAt: now,
						revokedByMemberId: membership.id,
						updatedAt: now
					})
					.where(
						and(
							eq(conversationAmbassadorAssignments.organizationId, organizationId),
							eq(conversationAmbassadorAssignments.conversationId, conversationId),
							eq(conversationAmbassadorAssignments.id, assignmentId),
							eq(conversationAmbassadorAssignments.status, 'active')
						)
					)
					.returning();
				if (!updated) return;
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId,
						conversationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'ambassador.assignment.revoked',
						subjectType: 'ambassador-assignment',
						subjectId: assignmentId,
						data: {
							assignment: {
								memberId: assignment.memberId,
								sourceId: assignment.sourceId,
								revokedByMemberId: membership.id
							}
						},
						occurredAt: now
					})
				);
			});
			const [revoked] = await database
				.select()
				.from(conversationAmbassadorAssignments)
				.where(eq(conversationAmbassadorAssignments.id, assignmentId));
			if (!revoked) throw new AmbassadorRepositoryError(404, 'not-found');
			return revoked;
		},

		async inspectInvitation(input: {
			organizationSlug: string;
			conversationSlug: string;
			token: string;
		}) {
			const organization = await directory.findOrganizationBySlug(input.organizationSlug);
			const conversation = organization
				? await directory.findConversation(organization.id, input.conversationSlug)
				: null;
			if (!organization || !conversation) {
				return { status: 'unknown' as const };
			}
			const tokenHash = await hashAmbassadorInvitationToken(input.token);
			const [invitation] = await database
				.select()
				.from(conversationAmbassadorInvitations)
				.where(eq(conversationAmbassadorInvitations.tokenHash, tokenHash))
				.limit(1);
			if (!invitation) return { status: 'unknown' as const };
			if (
				invitation.organizationId !== organization.id ||
				invitation.conversationId !== conversation.id
			) {
				return { status: 'wrong-conversation' as const };
			}
			const status = invitationState(invitation, clock());
			if (status !== 'active') return { status };
			const inviter = await directory.findMemberProfile(
				organization.id,
				invitation.createdByMemberId
			);
			return {
				status,
				organization: { name: organization.name, slug: organization.slug },
				conversation: { title: conversation.title, slug: conversation.slug },
				inviterName: inviter?.name ?? null
			};
		},

		async declineInvitation(input: {
			organizationSlug: string;
			conversationSlug: string;
			token: string;
		}) {
			const inspection = await this.inspectInvitation(input);
			if (inspection.status === 'unknown') throw new AmbassadorRepositoryError(404, 'unavailable');
			if (inspection.status === 'wrong-conversation') {
				throw new AmbassadorRepositoryError(404, 'wrong-conversation');
			}
			if (inspection.status !== 'active') {
				throw new AmbassadorRepositoryError(404, inspection.status);
			}
			return inspection;
		},

		async acceptInvitation(input: {
			organizationSlug: string;
			conversationSlug: string;
			token: string;
		}) {
			const user = authorization.user;
			const inspection = await this.inspectInvitation(input);
			if (inspection.status === 'unknown') throw new AmbassadorRepositoryError(404, 'unavailable');
			if (inspection.status === 'wrong-conversation') {
				throw new AmbassadorRepositoryError(404, 'wrong-conversation');
			}
			if (inspection.status !== 'active') {
				throw new AmbassadorRepositoryError(404, inspection.status);
			}
			const organization = (await directory.findOrganizationBySlug(input.organizationSlug))!;
			const conversation = (await directory.findConversation(
				organization.id,
				input.conversationSlug
			))!;
			const tokenHash = await hashAmbassadorInvitationToken(input.token);
			const [invitation] = await database
				.select()
				.from(conversationAmbassadorInvitations)
				.where(eq(conversationAmbassadorInvitations.tokenHash, tokenHash))
				.limit(1);
			if (!invitation) throw new AmbassadorRepositoryError(404, 'unavailable');
			const membership = await directory.ensureParticipantMembership(organization.id, user.id);
			const profile = await directory.findMemberProfile(organization.id, membership.id);
			const now = clock();
			const sourceName = profile?.name?.trim() || 'Ambassador';
			const [existingMapping] = await database
				.select()
				.from(organizationMemberAmbassadorSources)
				.where(
					and(
						eq(organizationMemberAmbassadorSources.organizationId, organization.id),
						eq(organizationMemberAmbassadorSources.memberId, membership.id)
					)
				)
				.limit(1);

			const result = await database.transaction(async (transaction) => {
				const reused = Boolean(existingMapping);
				let resolvedSource: { id: string; slug: string } | undefined = existingMapping
					? { id: existingMapping.sourceId, slug: '' }
					: undefined;
				if (!resolvedSource) {
					const source = await createAmbassadorSource(transaction as unknown as OrganizationDb, {
						organizationId: organization.id,
						name: sourceName,
						actorId: user.id,
						occurredAt: now
					});
					resolvedSource = source;
					await transaction.insert(organizationMemberAmbassadorSources).values({
						organizationId: organization.id,
						memberId: membership.id,
						sourceId: resolvedSource.id,
						createdAt: now
					});
					await transaction.insert(organizationEvents).values(
						createOrganizationEventRecord({
							organizationId: organization.id,
							conversationId: conversation.id,
							actorType: 'user',
							actorId: user.id,
							eventType: 'ambassador.source.associated',
							subjectType: 'source',
							subjectId: resolvedSource.id,
							data: {
								source: {
									sourceId: resolvedSource.id,
									memberId: membership.id,
									slug: resolvedSource.slug,
									reused: false
								}
							},
							occurredAt: now
						})
					);
				} else {
					const [source] = await transaction
						.select({ slug: organizationSources.slug })
						.from(organizationSources)
						.where(
							and(
								eq(organizationSources.organizationId, organization.id),
								eq(organizationSources.id, resolvedSource.id)
							)
						)
						.limit(1);
					resolvedSource = { id: resolvedSource.id, slug: source?.slug ?? '' };
				}
				const sourceId = resolvedSource.id;

				await transaction
					.insert(conversationAmbassadorInvitationAcceptances)
					.values({
						id: crypto.randomUUID(),
						organizationId: organization.id,
						conversationId: conversation.id,
						invitationId: invitation.id,
						memberId: membership.id,
						acceptedAt: now
					})
					.onConflictDoNothing({
						target: [
							conversationAmbassadorInvitationAcceptances.organizationId,
							conversationAmbassadorInvitationAcceptances.conversationId,
							conversationAmbassadorInvitationAcceptances.memberId
						]
					});

				const [existingAssignment] = await transaction
					.select()
					.from(conversationAmbassadorAssignments)
					.where(
						and(
							eq(conversationAmbassadorAssignments.organizationId, organization.id),
							eq(conversationAmbassadorAssignments.conversationId, conversation.id),
							eq(conversationAmbassadorAssignments.memberId, membership.id)
						)
					)
					.limit(1);

				const assignmentId = existingAssignment?.id ?? crypto.randomUUID();
				if (!existingAssignment) {
					await transaction.insert(conversationAmbassadorAssignments).values({
						id: assignmentId,
						organizationId: organization.id,
						conversationId: conversation.id,
						memberId: membership.id,
						sourceId,
						invitationId: invitation.id,
						invitedByMemberId: invitation.createdByMemberId,
						status: 'active',
						acceptedAt: now,
						createdAt: now,
						updatedAt: now
					});
				} else if (existingAssignment.status === 'revoked') {
					await transaction
						.update(conversationAmbassadorAssignments)
						.set({
							status: 'active',
							sourceId,
							invitationId: invitation.id,
							invitedByMemberId: invitation.createdByMemberId,
							acceptedAt: now,
							revokedAt: null,
							revokedByMemberId: null,
							updatedAt: now
						})
						.where(
							and(
								eq(conversationAmbassadorAssignments.organizationId, organization.id),
								eq(conversationAmbassadorAssignments.id, existingAssignment.id)
							)
						);
				}

				const events = [
					createOrganizationEventRecord({
						organizationId: organization.id,
						conversationId: conversation.id,
						actorType: 'user',
						actorId: user.id,
						eventType: 'ambassador.invitation.accepted',
						subjectType: 'ambassador-invitation',
						subjectId: invitation.id,
						data: { invitation: { invitationId: invitation.id, memberId: membership.id } },
						occurredAt: now
					})
				];
				if (!existingAssignment || existingAssignment.status === 'revoked') {
					events.push(
						createOrganizationEventRecord({
							organizationId: organization.id,
							conversationId: conversation.id,
							actorType: 'user',
							actorId: user.id,
							eventType: 'ambassador.assignment.activated',
							subjectType: 'ambassador-assignment',
							subjectId: assignmentId,
							data: {
								assignment: {
									memberId: membership.id,
									sourceId,
									invitationId: invitation.id
								}
							},
							occurredAt: now
						})
					);
				}
				if (reused && existingMapping) {
					events.push(
						createOrganizationEventRecord({
							organizationId: organization.id,
							conversationId: conversation.id,
							actorType: 'user',
							actorId: user.id,
							eventType: 'ambassador.source.associated',
							subjectType: 'source',
							subjectId: sourceId,
							data: {
								source: {
									sourceId,
									memberId: membership.id,
									slug: resolvedSource.slug,
									reused: true
								}
							},
							occurredAt: now
						})
					);
				}
				await transaction.insert(organizationEvents).values(events);
				return { assignmentId, sourceId, memberId: membership.id };
			});

			return result;
		},

		/** Discovery only: an assignment never becomes a generic conversation read grant. */
		async listAssignedConversationSummaries(organizationId: string) {
			const membership = await requireCurrentMembership(organizationId);
			const rows = await database
				.select({
					id: conversations.id,
					slug: conversations.slug,
					title: conversations.title,
					status: conversations.status,
					updatedAt: conversations.updatedAt
				})
				.from(conversationAmbassadorAssignments)
				.innerJoin(
					conversations,
					and(
						eq(conversations.organizationId, conversationAmbassadorAssignments.organizationId),
						eq(conversations.id, conversationAmbassadorAssignments.conversationId)
					)
				)
				.innerJoin(
					organizationSources,
					and(
						eq(
							organizationSources.organizationId,
							conversationAmbassadorAssignments.organizationId
						),
						eq(organizationSources.id, conversationAmbassadorAssignments.sourceId)
					)
				)
				.where(
					and(
						eq(conversationAmbassadorAssignments.organizationId, organizationId),
						eq(conversationAmbassadorAssignments.memberId, membership.id),
						eq(conversationAmbassadorAssignments.status, 'active')
					)
				)
				.orderBy(asc(conversations.title), asc(conversations.id));
			// Like getAssignedOverview, disabled sources remain visible to their assigned member.
			return rows.map((row) => ({
				...row,
				destination: `/admin/conversations/${encodeURIComponent(row.slug)}/ambassador` as const
			}));
		},

		async getAssignedOverview(organizationId: string, conversationId: string) {
			const membership = await directory.findMembership(organizationId, authorization.user.id);
			if (!membership) throw new AmbassadorRepositoryError(403, 'unavailable');
			const [assignment] = await database
				.select({
					id: conversationAmbassadorAssignments.id,
					sourceId: conversationAmbassadorAssignments.sourceId,
					status: conversationAmbassadorAssignments.status,
					acceptedAt: conversationAmbassadorAssignments.acceptedAt
				})
				.from(conversationAmbassadorAssignments)
				.where(
					and(
						eq(conversationAmbassadorAssignments.organizationId, organizationId),
						eq(conversationAmbassadorAssignments.conversationId, conversationId),
						eq(conversationAmbassadorAssignments.memberId, membership.id),
						eq(conversationAmbassadorAssignments.status, 'active')
					)
				)
				.limit(1);
			if (!assignment) throw new AmbassadorRepositoryError(403, 'unavailable');
			const [source] = await database
				.select({
					id: organizationSources.id,
					name: organizationSources.name,
					slug: organizationSources.slug,
					status: organizationSources.status
				})
				.from(organizationSources)
				.where(
					and(
						eq(organizationSources.organizationId, organizationId),
						eq(organizationSources.id, assignment.sourceId)
					)
				)
				.limit(1);
			if (!source) throw new AmbassadorRepositoryError(404, 'not-found');
			const metrics = await loadOverviewMetrics(
				database,
				organizationId,
				conversationId,
				source.id
			);
			return { assignment, source, metrics };
		},

		async findActiveAssignmentSource(organizationId: string, conversationId: string) {
			return (await findActiveAssignment(organizationId, conversationId))?.source ?? null;
		},

		/** The current ambassador's single live own-source report, if they created one. */
		async getOwnReport(organizationId: string, conversationId: string) {
			const assignment = await findActiveAssignment(organizationId, conversationId);
			if (!assignment) throw new AmbassadorRepositoryError(404, 'not-found');
			return findAmbassadorOwnSourceReport(database, organizationId, conversationId, assignment.id);
		},

		/** Create (or return) the report; its source comes from the active assignment only. */
		async createOwnReport(organizationId: string, conversationId: string) {
			const assignment = await findActiveAssignment(organizationId, conversationId);
			if (!assignment) throw new AmbassadorRepositoryError(404, 'not-found');
			return createAmbassadorOwnSourceReport(database, authorization, {
				organizationId,
				conversationId,
				assignmentId: assignment.id,
				sourceId: assignment.source.id,
				name: assignment.source.name
			});
		},

		async hasActiveAssignment(organizationId: string, conversationId: string) {
			return Boolean(await this.findActiveAssignmentSource(organizationId, conversationId));
		},

		async getConversationShell(organizationId: string, conversationSlug: string) {
			const [conversation] = await database
				.select({
					id: conversations.id,
					slug: conversations.slug,
					title: conversations.title,
					description: conversations.description,
					status: conversations.status,
					accessMode: conversations.accessMode,
					defaultLanguage: conversations.defaultLanguage,
					additionalLanguages: conversations.additionalLanguages,
					createdAt: conversations.createdAt,
					updatedAt: conversations.updatedAt
				})
				.from(conversations)
				.where(
					and(
						eq(conversations.organizationId, organizationId),
						eq(conversations.slug, conversationSlug)
					)
				)
				.limit(1);
			return conversation ?? null;
		},

		async getAssignedOverviewBySlug(organizationSlug: string, conversationSlug: string) {
			const organization = await directory.findOrganizationBySlug(organizationSlug);
			const conversation = organization
				? await directory.findConversation(organization.id, conversationSlug)
				: null;
			if (!organization || !conversation) throw new AmbassadorRepositoryError(404, 'not-found');
			const overview = await this.getAssignedOverview(organization.id, conversation.id);
			return { organization, conversation, ...overview };
		},

		async createOwnReportBySlug(organizationSlug: string, conversationSlug: string) {
			const organization = await directory.findOrganizationBySlug(organizationSlug);
			const conversation = organization
				? await directory.findConversation(organization.id, conversationSlug)
				: null;
			if (!organization || !conversation) throw new AmbassadorRepositoryError(404, 'not-found');
			const report = await this.createOwnReport(organization.id, conversation.id);
			return { organization, conversation, report };
		}
	};
};

const createAmbassadorSource = async (
	transaction: OrganizationDb,
	input: { organizationId: string; name: string; actorId: string; occurredAt: Date }
) => {
	const sourceId = crypto.randomUUID();
	const baseSlug = sourceSlugBase(input.name);
	for (let suffix = 1; suffix <= 100; suffix += 1) {
		const slug = suffix === 1 ? baseSlug : `${baseSlug}-${suffix}`;
		try {
			await transaction.insert(organizationSources).values({
				id: sourceId,
				organizationId: input.organizationId,
				name: input.name,
				slug,
				createdAt: input.occurredAt,
				updatedAt: input.occurredAt
			});
			await transaction.insert(organizationSourceTags).values({
				organizationId: input.organizationId,
				sourceId,
				tag: 'ambassador'
			});
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					actorType: 'user',
					actorId: input.actorId,
					eventType: 'source.created',
					subjectType: 'source',
					subjectId: sourceId,
					data: {
						source: { name: input.name, slug, status: 'active', tags: ['ambassador'] }
					},
					occurredAt: input.occurredAt
				})
			);
			return { id: sourceId, slug };
		} catch (cause) {
			if (!isUniqueViolation(cause)) throw cause;
		}
	}
	throw new Error('Unable to allocate a unique ambassador source slug.');
};

export type AmbassadorRepository = ReturnType<typeof createAmbassadorRepository>;
