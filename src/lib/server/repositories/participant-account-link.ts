import { finalizeConversationAnalysisRequest } from '$lib/server/analysis/dispatch';
import {
	lockConversationVersions,
	requestConversationAnalysis
} from '$lib/server/conversation-analysis-request';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationCardSubmissions,
	conversationParticipantAttributions,
	conversations,
	organizationState,
	participantMerges,
	participants,
	voteInvalidations,
	votes
} from '$lib/server/db/organization/schema';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';

export type ParticipantAccountLinkResult =
	| { status: 'missing' }
	| { status: 'already-linked'; participantId: string }
	| { status: 'attached'; participantId: string }
	| { status: 'merged'; participantId: string; affectedConversationIds: string[] };

export const createParticipantAccountLinkRepository = (database: OrganizationDb) => ({
	async linkAnonymousParticipant(input: {
		organizationId: string;
		anonymousParticipantId: string;
		memberId: string;
		analysisEnvironment?: App.Platform['env'];
	}): Promise<ParticipantAccountLinkResult> {
		const [source] = await database
			.select({
				id: participants.id,
				status: participants.status,
				mergedIntoId: participants.mergedIntoId
			})
			.from(participants)
			.where(
				and(
					eq(participants.organizationId, input.organizationId),
					eq(participants.id, input.anonymousParticipantId)
				)
			)
			.limit(1);
		if (!source) return { status: 'missing' };
		if (source.status === 'merged' && source.mergedIntoId) {
			return { status: 'already-linked', participantId: source.mergedIntoId };
		}
		if (source.status === 'active') {
			return { status: 'already-linked', participantId: source.id };
		}
		if (source.status !== 'anonymous') return { status: 'missing' };

		const [target] = await database
			.select({ id: participants.id })
			.from(participants)
			.where(
				and(
					eq(participants.organizationId, input.organizationId),
					eq(participants.memberId, input.memberId),
					eq(participants.status, 'active')
				)
			)
			.limit(1);

		if (!target) {
			const attached = await database
				.update(participants)
				.set({ memberId: input.memberId, status: 'active', linkedAt: new Date() })
				.where(
					and(
						eq(participants.organizationId, input.organizationId),
						eq(participants.id, source.id),
						eq(participants.status, 'anonymous')
					)
				)
				.returning({ id: participants.id });
			if (attached[0]) return { status: 'attached', participantId: attached[0].id };
			return this.linkAnonymousParticipant(input);
		}

		const [existingMerge] = await database
			.select({ targetParticipantId: participantMerges.targetParticipantId })
			.from(participantMerges)
			.where(
				and(
					eq(participantMerges.organizationId, input.organizationId),
					eq(participantMerges.sourceParticipantId, source.id)
				)
			)
			.limit(1);
		if (existingMerge) {
			return { status: 'already-linked', participantId: existingMerge.targetParticipantId };
		}

		const sourceAttributions = await database
			.select({
				conversationId: conversationParticipantAttributions.conversationId,
				sourceId: conversationParticipantAttributions.sourceId,
				channel: conversationParticipantAttributions.channel,
				participantCreated: conversationParticipantAttributions.participantCreated,
				firstEnteredAt: conversationParticipantAttributions.firstEnteredAt
			})
			.from(conversationParticipantAttributions)
			.where(
				and(
					eq(conversationParticipantAttributions.organizationId, input.organizationId),
					eq(conversationParticipantAttributions.participantId, source.id)
				)
			);

		const sourceVotes = await database
			.select({
				id: votes.id,
				conversationId: votes.conversationId,
				statementId: votes.statementId
			})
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
					eq(votes.organizationId, input.organizationId),
					eq(votes.participantId, source.id),
					isNull(voteInvalidations.voteId)
				)
			);
		const targetVotes = sourceVotes.length
			? await database
					.select({
						id: votes.id,
						conversationId: votes.conversationId,
						statementId: votes.statementId
					})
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
							eq(votes.organizationId, input.organizationId),
							eq(votes.participantId, target.id),
							inArray(votes.conversationId, [
								...new Set(sourceVotes.map(({ conversationId }) => conversationId))
							]),
							isNull(voteInvalidations.voteId)
						)
					)
			: [];
		const targetVoteBySubject = new Map(
			targetVotes.map((vote) => [`${vote.conversationId}:${vote.statementId}`, vote.id])
		);
		const duplicateVotes = sourceVotes.flatMap((vote) => {
			const supersededByVoteId = targetVoteBySubject.get(
				`${vote.conversationId}:${vote.statementId}`
			);
			return supersededByVoteId ? [{ ...vote, supersededByVoteId }] : [];
		});
		const affectedConversationIds = [
			...new Set(sourceVotes.map(({ conversationId }) => conversationId))
		];
		const mergeId = crypto.randomUUID();
		const occurredAt = new Date();
		const nextParticipantVersion = sql<number>`(
			select ${organizationState.participantVersion} + 1
			from ${organizationState}
			where ${organizationState.organizationId} = ${input.organizationId}
		)`;
		const analysisRequests = affectedConversationIds.map((conversationId) => {
			const nextInputVersion = sql<number>`(
				select ${conversations.analysisInputVersion} + 1
				from ${conversations}
				where ${conversations.organizationId} = ${input.organizationId}
					and ${conversations.id} = ${conversationId}
			)`;
			return {
				conversationId,
				nextInputVersion,
				request: requestConversationAnalysis(database, {
					organizationId: input.organizationId,
					conversationId,
					targetInputVersion: nextInputVersion,
					targetVoteVersion: sql`(
						select ${conversations.voteVersion} from ${conversations}
						where ${conversations.organizationId} = ${input.organizationId}
							and ${conversations.id} = ${conversationId}
					)`,
					reason: 'reconcile',
					requestedAt: occurredAt
				})
			};
		});

		try {
			await database.batch([
				// Sorted lock order keeps concurrent merges touching the same conversations deadlock-free.
				...[...affectedConversationIds]
					.sort()
					.map((conversationId) =>
						lockConversationVersions(database, input.organizationId, conversationId)
					),
				database.insert(participantMerges).values({
					id: mergeId,
					organizationId: input.organizationId,
					sourceParticipantId: source.id,
					targetParticipantId: target.id,
					participantVersion: nextParticipantVersion,
					createdAt: occurredAt
				}),
				...sourceAttributions.map((attribution) =>
					database
						.insert(conversationParticipantAttributions)
						.values({
							organizationId: input.organizationId,
							conversationId: attribution.conversationId,
							participantId: target.id,
							sourceId: attribution.sourceId,
							channel: attribution.channel,
							participantCreated: attribution.participantCreated,
							firstEnteredAt: attribution.firstEnteredAt
						})
						.onConflictDoNothing()
				),
				...duplicateVotes.map((vote) =>
					database.insert(voteInvalidations).values({
						voteId: vote.id,
						organizationId: input.organizationId,
						conversationId: vote.conversationId,
						supersededByVoteId: vote.supersededByVoteId,
						participantMergeId: mergeId,
						reason: 'account_merge',
						analysisInputVersion: sql`(
							select ${conversations.analysisInputVersion} + 1 from ${conversations}
							where ${conversations.organizationId} = ${input.organizationId}
								and ${conversations.id} = ${vote.conversationId}
						)`
					})
				),
				...analysisRequests.map(({ request }) => request.mutation),
				...analysisRequests.map(({ conversationId }) =>
					database
						.update(conversations)
						.set({ analysisInputVersion: sql`${conversations.analysisInputVersion} + 1` })
						.where(
							and(
								eq(conversations.organizationId, input.organizationId),
								eq(conversations.id, conversationId)
							)
						)
				),
				database
					.update(participants)
					.set({ status: 'merged', memberId: null, mergedIntoId: target.id, linkedAt: occurredAt })
					.where(
						and(
							eq(participants.organizationId, input.organizationId),
							eq(participants.id, source.id),
							eq(participants.status, 'anonymous')
						)
					),
				database
					.update(organizationState)
					.set({ participantVersion: sql`${organizationState.participantVersion} + 1` })
					.where(eq(organizationState.organizationId, input.organizationId))
			]);
		} catch (cause) {
			const [concurrentMerge] = await database
				.select({ targetParticipantId: participantMerges.targetParticipantId })
				.from(participantMerges)
				.where(
					and(
						eq(participantMerges.organizationId, input.organizationId),
						eq(participantMerges.sourceParticipantId, source.id)
					)
				)
				.limit(1);
			if (concurrentMerge) {
				return {
					status: 'already-linked',
					participantId: concurrentMerge.targetParticipantId
				};
			}
			throw cause;
		}

		await Promise.all(
			analysisRequests.map(({ conversationId, request }) =>
				finalizeConversationAnalysisRequest(
					database,
					request,
					{ organizationId: input.organizationId, conversationId },
					input.analysisEnvironment
				)
			)
		);
		return {
			status: 'merged',
			participantId: target.id,
			affectedConversationIds
		};
	},

	async hasActivity(organizationId: string, participantId: string) {
		const [activity] = await database
			.select({ id: conversationCardSubmissions.id })
			.from(conversationCardSubmissions)
			.where(
				and(
					eq(conversationCardSubmissions.organizationId, organizationId),
					eq(conversationCardSubmissions.participantId, participantId)
				)
			)
			.limit(1);
		return Boolean(activity);
	}
});

export type ParticipantAccountLinkRepository = ReturnType<
	typeof createParticipantAccountLinkRepository
>;
