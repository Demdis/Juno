import { getRequestEvent } from '$app/server';
import type { AnalysisEnvironment } from '$lib/server/analysis/config';
import { finalizeConversationAnalysisRequest } from '$lib/server/analysis/dispatch';
import { requestConversationAnalysis } from '$lib/server/conversation-analysis-request';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { conversations, participants, statements, votes } from '$lib/server/db/organization/schema';
import type { VoteValue } from '$lib/conversation-voting/contracts';
import { and, asc, eq } from 'drizzle-orm';

export const developmentParticipantCookie = 'juno_demo_participant';

export const developmentConversation = {
	organizationId: 'org_demo',
	organizationName: 'Juno Demo',
	organizationSlug: 'demo',
	conversationId: 'conversation_demo_media',
	conversationSlug: 'media-and-democracy',
	initialVoteTarget: 8
} as const;

const participantIdPattern = /^demo_participant_[0-9a-f-]{36}$/;

export function isDevelopmentParticipantId(value: string | undefined): value is string {
	return Boolean(value && participantIdPattern.test(value));
}

export function createDevelopmentParticipantId(): string {
	return `demo_participant_${crypto.randomUUID()}`;
}

export async function ensureDevelopmentParticipant(
	database: OrganizationDb,
	participantId: string
): Promise<void> {
	await database
		.insert(participants)
		.values({
			id: participantId,
			organizationId: developmentConversation.organizationId,
			memberId: participantId,
			status: 'active'
		})
		.onConflictDoNothing();
}

export async function loadDevelopmentConversation(database: OrganizationDb, participantId: string) {
	const [conversation] = await database
		.select({
			id: conversations.id,
			title: conversations.title,
			description: conversations.description,
			status: conversations.status
		})
		.from(conversations)
		.where(
			and(
				eq(conversations.organizationId, developmentConversation.organizationId),
				eq(conversations.id, developmentConversation.conversationId),
				eq(conversations.slug, developmentConversation.conversationSlug)
			)
		)
		.limit(1);

	if (!conversation) return null;

	const [statementRows, voteRows] = await Promise.all([
		database
			.select({
				id: statements.id,
				body: statements.body,
				authorName: statements.authorName,
				authorAvatarUrl: statements.authorAvatarUrl,
				position: statements.position
			})
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, developmentConversation.organizationId),
					eq(statements.conversationId, conversation.id),
					eq(statements.status, 'published')
				)
			)
			.orderBy(asc(statements.position), asc(statements.id)),
		database
			.select({ statementId: votes.statementId, value: votes.value })
			.from(votes)
			.where(
				and(
					eq(votes.organizationId, developmentConversation.organizationId),
					eq(votes.conversationId, conversation.id),
					eq(votes.participantId, participantId)
				)
			)
	]);

	return {
		conversation,
		statements: statementRows,
		votes: voteRows,
		initialVoteTarget: Math.min(developmentConversation.initialVoteTarget, statementRows.length)
	};
}

export async function castDevelopmentVote(
	database: OrganizationDb,
	input: {
		participantId: string;
		statementId: string;
		value: VoteValue;
		submissionId: string;
	}
): Promise<'accepted' | 'replayed' | 'already-answered'> {
	const [replay] = await database
		.select({ statementId: votes.statementId, value: votes.value })
		.from(votes)
		.where(
			and(
				eq(votes.organizationId, developmentConversation.organizationId),
				eq(votes.conversationId, developmentConversation.conversationId),
				eq(votes.idempotencyKey, input.submissionId)
			)
		)
		.limit(1);

	if (replay) {
		if (replay.statementId !== input.statementId || replay.value !== input.value) {
			throw new Error('Idempotency key was reused with different vote content');
		}
		return 'replayed';
	}

	const [existingVote] = await database
		.select({ id: votes.id })
		.from(votes)
		.where(
			and(
				eq(votes.organizationId, developmentConversation.organizationId),
				eq(votes.conversationId, developmentConversation.conversationId),
				eq(votes.participantId, input.participantId),
				eq(votes.statementId, input.statementId)
			)
		)
		.limit(1);
	if (existingVote) return 'already-answered';

	const [[statement], [conversation]] = await Promise.all([
		database
			.select({ id: statements.id })
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, developmentConversation.organizationId),
					eq(statements.conversationId, developmentConversation.conversationId),
					eq(statements.id, input.statementId),
					eq(statements.status, 'published')
				)
			)
			.limit(1),
		database
			.select({
				voteVersion: conversations.voteVersion,
				analysisInputVersion: conversations.analysisInputVersion
			})
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, developmentConversation.organizationId),
					eq(conversations.id, developmentConversation.conversationId),
					eq(conversations.status, 'open')
				)
			)
			.limit(1)
	]);

	if (!statement || !conversation) throw new Error('Development conversation card is unavailable');
	const voteVersion = conversation.voteVersion + 1;
	const analysisInputVersion = conversation.analysisInputVersion + 1;
	const analysisRequest = requestConversationAnalysis(database, {
		organizationId: developmentConversation.organizationId,
		conversationId: developmentConversation.conversationId,
		targetInputVersion: analysisInputVersion,
		targetVoteVersion: voteVersion,
		reason: 'vote-window'
	});

	await database.batch([
		database.insert(votes).values({
			id: `vote_${input.submissionId}`,
			organizationId: developmentConversation.organizationId,
			conversationId: developmentConversation.conversationId,
			participantId: input.participantId,
			statementId: input.statementId,
			value: input.value,
			voteVersion,
			idempotencyKey: input.submissionId
		}),
		analysisRequest.mutation,
		database
			.update(conversations)
			.set({ voteVersion, analysisInputVersion })
			.where(
				and(
					eq(conversations.organizationId, developmentConversation.organizationId),
					eq(conversations.id, developmentConversation.conversationId),
					eq(conversations.voteVersion, conversation.voteVersion),
					eq(conversations.analysisInputVersion, conversation.analysisInputVersion)
				)
			)
	]);
	let env: AnalysisEnvironment | undefined;
	try {
		env = getRequestEvent().platform?.env;
	} catch {
		env = process.env as AnalysisEnvironment;
	}
	await finalizeConversationAnalysisRequest(
		database,
		analysisRequest,
		{
			organizationId: developmentConversation.organizationId,
			conversationId: developmentConversation.conversationId
		},
		env
	);

	return 'accepted';
}
