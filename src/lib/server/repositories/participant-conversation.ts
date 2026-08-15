import type {
	CardSubmission,
	ConversationAnswer,
	ConversationCard,
	ConversationVotingState,
	SubmitConversationCardResult
} from '$lib/conversation-voting/contracts';
import { conversationCardSchema } from '$lib/conversation-voting/schemas';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationCardSubmissions,
	conversationFlowCards,
	conversations,
	participants,
	statements,
	votes
} from '$lib/server/db/organization/schema';
import { and, asc, eq, sql } from 'drizzle-orm';

export interface ResolvedParticipantConversation {
	id: string;
	organizationId: string;
	slug: string;
	title: string;
	description: string | null;
	accessMode: 'public_listed' | 'public_unlisted' | 'private';
	authenticationRequired: boolean;
	status: 'draft' | 'open' | 'closed' | 'archived';
	initialVoteTarget: number;
}

export interface StatementSelectionContext {
	organizationId: string;
	conversationId: string;
	participantId: string;
	statements: Array<{ id: string; body: string; position: number | null; createdAt: Date }>;
	answeredStatementIds: Set<string>;
}

export interface StatementSelector {
	selectNext(
		context: StatementSelectionContext
	): { id: string; body: string; position: number | null } | null;
}

/** Deterministic baseline that can be replaced by the clustering selector without changing callers. */
export const orderedStatementSelector: StatementSelector = {
	selectNext({ statements: available, answeredStatementIds }) {
		return (
			available.find(
				(statement) => statement.position === null && !answeredStatementIds.has(statement.id)
			) ?? null
		);
	}
};

const answerMatchesCard = (answer: ConversationAnswer, card: ConversationCard) =>
	answer.kind === card.kind;

const fingerprintAnswer = async (answer: ConversationAnswer) => {
	const bytes = new TextEncoder().encode(JSON.stringify(answer));
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

export const createParticipantConversationRepository = (
	database: OrganizationDb,
	statementSelector: StatementSelector = orderedStatementSelector
) => ({
	async findConversation(organizationId: string, conversationSlug: string) {
		const [conversation] = await database
			.select({
				id: conversations.id,
				organizationId: conversations.organizationId,
				slug: conversations.slug,
				title: conversations.title,
				description: conversations.description,
				accessMode: conversations.accessMode,
				authenticationRequired: conversations.authenticationRequired,
				status: conversations.status,
				initialVoteTarget: conversations.initialVoteTarget
			})
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, organizationId),
					eq(conversations.slug, conversationSlug)
				)
			)
			.limit(1);
		return conversation;
	},

	async ensureParticipant(
		organizationId: string,
		identity: { participantId?: string; memberId?: string }
	) {
		if (identity.memberId) {
			const [existing] = await database
				.select({ id: participants.id })
				.from(participants)
				.where(
					and(
						eq(participants.organizationId, organizationId),
						eq(participants.memberId, identity.memberId),
						eq(participants.status, 'active')
					)
				)
				.limit(1);
			if (existing) return existing.id;
		}

		const participantId = identity.participantId ?? `participant_${crypto.randomUUID()}`;
		await database
			.insert(participants)
			.values({
				id: participantId,
				organizationId,
				memberId: identity.memberId ?? null,
				status: identity.memberId ? 'active' : 'anonymous',
				linkedAt: identity.memberId ? new Date() : null
			})
			.onConflictDoNothing();

		if (identity.memberId) {
			const [created] = await database
				.select({ id: participants.id })
				.from(participants)
				.where(
					and(
						eq(participants.organizationId, organizationId),
						eq(participants.memberId, identity.memberId),
						eq(participants.status, 'active')
					)
				)
				.limit(1);
			if (!created) throw new Error('Participant could not be resolved');
			return created.id;
		}

		const [anonymousParticipant] = await database
			.select({ id: participants.id })
			.from(participants)
			.where(
				and(
					eq(participants.organizationId, organizationId),
					eq(participants.id, participantId),
					eq(participants.status, 'anonymous')
				)
			)
			.limit(1);
		if (!anonymousParticipant) throw new Error('Anonymous participant could not be resolved');
		return anonymousParticipant.id;
	},

	async getState(
		conversation: ResolvedParticipantConversation,
		participantId: string
	): Promise<ConversationVotingState> {
		const [statementRows, voteRows, flowRows, submissionRows] = await Promise.all([
			database
				.select({
					id: statements.id,
					body: statements.body,
					position: statements.position,
					createdAt: statements.createdAt
				})
				.from(statements)
				.where(
					and(
						eq(statements.organizationId, conversation.organizationId),
						eq(statements.conversationId, conversation.id),
						eq(statements.status, 'published')
					)
				)
				.orderBy(asc(statements.createdAt), asc(statements.id)),
			database
				.select({ statementId: votes.statementId })
				.from(votes)
				.where(
					and(
						eq(votes.organizationId, conversation.organizationId),
						eq(votes.conversationId, conversation.id),
						eq(votes.participantId, participantId)
					)
				),
			database
				.select({
					id: conversationFlowCards.id,
					kind: conversationFlowCards.kind,
					position: conversationFlowCards.position,
					config: conversationFlowCards.config,
					createdAt: conversationFlowCards.createdAt
				})
				.from(conversationFlowCards)
				.where(
					and(
						eq(conversationFlowCards.organizationId, conversation.organizationId),
						eq(conversationFlowCards.conversationId, conversation.id),
						eq(conversationFlowCards.status, 'active')
					)
				)
				.orderBy(asc(conversationFlowCards.createdAt), asc(conversationFlowCards.id)),
			database
				.select({
					subjectType: conversationCardSubmissions.subjectType,
					subjectId: conversationCardSubmissions.subjectId
				})
				.from(conversationCardSubmissions)
				.where(
					and(
						eq(conversationCardSubmissions.organizationId, conversation.organizationId),
						eq(conversationCardSubmissions.conversationId, conversation.id),
						eq(conversationCardSubmissions.participantId, participantId)
					)
				)
		]);

		const summary = { id: conversation.id, title: conversation.title };
		const answeredStatementIds = new Set(voteRows.map((vote) => vote.statementId));
		const answeredFlowIds = new Set(
			submissionRows
				.filter((submission) => submission.subjectType === 'flow-card')
				.map((submission) => submission.subjectId)
		);
		const clusterResultCardIds = new Set(
			flowRows.filter((card) => card.kind === 'cluster-result').map((card) => card.id)
		);
		const clusterResultAcknowledged = submissionRows.some(
			(submission) =>
				submission.subjectType === 'flow-card' &&
				clusterResultCardIds.has(submission.subjectId)
		);
		const initialStageActive = clusterResultCardIds.size > 0 && !clusterResultAcknowledged;
		const progressTarget = initialStageActive
			? Math.min(conversation.initialVoteTarget, statementRows.length)
			: statementRows.length;
		const progress = {
			completed: Math.min(answeredStatementIds.size, progressTarget),
			target: progressTarget,
			available: statementRows.length
		};
		const clusterResult = { status: 'unavailable' as const };

		if (conversation.status !== 'open') {
			return {
				status: 'completed',
				conversation: summary,
				progress,
				clusterResult,
				reason: 'conversation-closed'
			};
		}

		const sequenceIndex = answeredStatementIds.size + answeredFlowIds.size;
		const fixedStatement = statementRows.find(
			(statement) => statement.position === sequenceIndex && !answeredStatementIds.has(statement.id)
		);
		const fixedFlow = flowRows.find(
			(card) => card.position === sequenceIndex && !answeredFlowIds.has(card.id)
		);

		let card: ConversationCard | null = null;
		if (fixedStatement) {
			card = {
				kind: 'statement',
				cardInstanceId: fixedStatement.id,
				statement: { text: fixedStatement.body, attribution: 'A community participant' }
			};
		} else if (fixedFlow) {
			card = conversationCardSchema.parse({
				...fixedFlow.config,
				kind: fixedFlow.kind,
				cardInstanceId: fixedFlow.id
			});
		} else if (progress.completed < progress.target) {
			const selected = statementSelector.selectNext({
				organizationId: conversation.organizationId,
				conversationId: conversation.id,
				participantId,
				statements: statementRows,
				answeredStatementIds
			});
			if (selected) {
				card = {
					kind: 'statement',
					cardInstanceId: selected.id,
					statement: { text: selected.body, attribution: 'A community participant' }
				};
			}
		} else {
			const endingFlow = flowRows.find(
				(candidate) => candidate.position === null && !answeredFlowIds.has(candidate.id)
			);
			if (endingFlow) {
				card = conversationCardSchema.parse({
					...endingFlow.config,
					kind: endingFlow.kind,
					cardInstanceId: endingFlow.id
				});
			}
		}

		if (!card) {
			return {
				status: 'completed',
				conversation: summary,
				progress,
				clusterResult,
				reason: 'answered-all'
			};
		}
		return { status: 'active', conversation: summary, progress, clusterResult, card };
	},

	async submit(
		conversation: ResolvedParticipantConversation,
		participantId: string,
		submission: CardSubmission
	): Promise<SubmitConversationCardResult> {
		const fingerprint = await fingerprintAnswer(submission.answer);
		const [replay] = await database
			.select({ answerFingerprint: conversationCardSubmissions.answerFingerprint })
			.from(conversationCardSubmissions)
			.where(
				and(
					eq(conversationCardSubmissions.organizationId, conversation.organizationId),
					eq(conversationCardSubmissions.conversationId, conversation.id),
					eq(conversationCardSubmissions.id, submission.submissionId)
				)
			)
			.limit(1);
		if (replay) {
			if (replay.answerFingerprint !== fingerprint) throw new Error('Idempotency conflict');
			return { state: await this.getState(conversation, participantId), disposition: 'replayed' };
		}

		const current = await this.getState(conversation, participantId);
		if (current.status !== 'active' || current.card.cardInstanceId !== submission.cardInstanceId) {
			return {
				state: current,
				disposition: 'recovered',
				notice: {
					code: 'stale-card',
					tone: 'info',
					message: 'That card is no longer current. We moved you to the next one.'
				}
			};
		}
		if (!answerMatchesCard(submission.answer, current.card)) {
			return {
				state: current,
				disposition: 'recovered',
				validationError: { message: 'The answer does not match the current card.' }
			};
		}

		const receipt = database.insert(conversationCardSubmissions).values({
			id: submission.submissionId,
			organizationId: conversation.organizationId,
			conversationId: conversation.id,
			participantId,
			subjectType: current.card.kind === 'statement' ? 'statement' : 'flow-card',
			subjectId: current.card.cardInstanceId,
			answerFingerprint: fingerprint
		});

		try {
			if (current.card.kind === 'statement' && submission.answer.kind === 'statement') {
				await database.batch([
					receipt,
					database.insert(votes).values({
						id: crypto.randomUUID(),
						organizationId: conversation.organizationId,
						conversationId: conversation.id,
						participantId,
						statementId: current.card.cardInstanceId,
						value: submission.answer.value,
						voteVersion: sql`(
							select ${conversations.voteVersion} + 1
							from ${conversations}
							where ${conversations.organizationId} = ${conversation.organizationId}
								and ${conversations.id} = ${conversation.id}
						)`,
						idempotencyKey: submission.submissionId
					}),
					database
						.update(conversations)
						.set({ voteVersion: sql`${conversations.voteVersion} + 1` })
						.where(
							and(
								eq(conversations.organizationId, conversation.organizationId),
								eq(conversations.id, conversation.id),
								eq(conversations.status, 'open')
							)
						)
				]);
			} else {
				await receipt;
			}
		} catch (cause) {
			const [acceptedReplay] = await database
				.select({ answerFingerprint: conversationCardSubmissions.answerFingerprint })
				.from(conversationCardSubmissions)
				.where(
					and(
						eq(conversationCardSubmissions.organizationId, conversation.organizationId),
						eq(conversationCardSubmissions.conversationId, conversation.id),
						eq(conversationCardSubmissions.id, submission.submissionId)
					)
				)
				.limit(1);
			if (acceptedReplay?.answerFingerprint === fingerprint) {
				return {
					state: await this.getState(conversation, participantId),
					disposition: 'replayed'
				};
			}

			const recoveredState = await this.getState(conversation, participantId);
			if (
				recoveredState.status !== 'active' ||
				recoveredState.card.cardInstanceId !== current.card.cardInstanceId
			) {
				return {
					state: recoveredState,
					disposition: 'recovered',
					notice: {
						code: 'already-answered',
						tone: 'info',
						message: 'That card was already answered. We moved you to the next one.'
					}
				};
			}
			throw cause;
		}

		return { state: await this.getState(conversation, participantId), disposition: 'accepted' };
	}
});

export type ParticipantConversationRepository = ReturnType<
	typeof createParticipantConversationRepository
>;
