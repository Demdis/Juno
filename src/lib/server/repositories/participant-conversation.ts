import { getRequestEvent } from '$app/server';
import { statementBodySchema } from '../../statement-content';
import type { VotingButtonConfiguration } from '$lib/conversation-voting/voting-buttons';
import type {
	CardSubmission,
	ConversationAnswer,
	ConversationCard,
	ConversationVotingState,
	SubmitConversationCardResult
} from '$lib/conversation-voting/contracts';
import { conversationCardSchema } from '$lib/conversation-voting/schemas';
import {
	canonicalizeLanguage,
	getLanguageDisplayName,
	selectPreferredLanguage
} from '$lib/language-preference';
import { finalizeConversationAnalysisRequest } from '$lib/server/analysis/dispatch';
import { requestConversationAnalysis } from '$lib/server/conversation-analysis-request';
import { validateFlowCardAnswer } from '$lib/server/conversation-flow-answer';
import {
	isRapidVotingWindow,
	RAPID_VOTE_COOLDOWN_MS,
	RAPID_VOTE_THRESHOLD
} from '$lib/server/conversation-vote-abuse';
import { timestampMsValue } from '$lib/server/db/columns';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { createOrganizationEventInsert } from '$lib/server/organization-events';
import { createAnalysisResultRepository } from '$lib/server/repositories/analysis-results';
import { createParticipantSourceResolver } from '$lib/server/repositories/organization-sources';
import { traced } from '$lib/server/tracing';
import {
	assessAndStoreStatementModeration,
	createStatementModerationService,
	scheduleStatementModeration,
	type StatementModerationService
} from '$lib/server/statement-moderation';
import {
	createTextTranslationService,
	type TextTranslationService
} from '$lib/server/text-translation';
import {
	conversationAnalysisPublications,
	conversationCardSubmissions,
	conversationClusterStates,
	conversationFlowCards,
	conversationParticipantActivity,
	conversationParticipantAttributions,
	conversationSurfaceContent,
	conversations,
	metadataAnswers,
	participantClusterAssignments,
	participants,
	statements,
	statementTranslations,
	voteAbuseIncidents,
	voteInvalidations,
	votes
} from '$lib/server/db/organization/schema';
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, ne, or, sql } from 'drizzle-orm';

export interface ResolvedParticipantConversation {
	id: string;
	organizationId: string;
	slug: string;
	title: string;
	coverImage: string | null;
	votingContent: Record<string, { headerMarkdown: string | null; footerMarkdown: string | null }>;
	reportContent: Record<string, { headerMarkdown: string | null; footerMarkdown: string | null }>;
	accessMode: 'public_listed' | 'public_unlisted' | 'private';
	authenticationRequired: boolean;
	participantStatementsEnabled: boolean;
	pendingStatementsVisible: boolean;
	butterflyEnabled: boolean;
	status: 'draft' | 'open' | 'closed' | 'archived';
	defaultLanguage: string;
	additionalLanguages: string[];
	votingButtons: VotingButtonConfiguration | null;
	preferredLanguages?: string[];
	initialVoteTarget: number;
}

export type ConversationClusterStateUpdate =
	| { status: 'unavailable' }
	| { status: 'processing'; targetVoteVersion: number; startedAt?: Date }
	| { status: 'ready'; publishedVoteVersion: number; completedAt?: Date }
	| { status: 'failed'; targetVoteVersion?: number; errorMessage: string; completedAt?: Date };

export interface ParticipantClusterAssignmentInput {
	participantId: string;
	voteVersion: number;
	clusterId: string;
	clusterLabel: string;
	clusterSummary?: string;
	participantCount?: number;
	generatedAt?: Date;
}

export interface SelectedStatement {
	id: string;
	body: string;
	originalLanguage: string;
	authorName: string | null;
	authorAvatarUrl: string | null;
	position: number | null;
}

const stableRandomRank = (value: string) => {
	let hash = 0x811c9dc5;
	for (let index = 0; index < value.length; index += 1) {
		hash ^= value.charCodeAt(index);
		hash = Math.imul(hash, 0x01000193);
	}
	return hash >>> 0;
};

/** Stable across query/submission while distributing fallback order between participants. */
export const stableRandomStatementOffset = (
	organizationId: string,
	conversationId: string,
	participantId: string,
	candidateCount: number
) => {
	if (candidateCount <= 0) return 0;
	return stableRandomRank(`${organizationId}:${conversationId}:${participantId}`) % candidateCount;
};

/** Imported votes can skip the cluster-result's fixed index; still cut over after the target. */
export const shouldOfferClusterResultCutover = (input: {
	initialStageActive: boolean;
	answeredStatementCount: number;
	progressTarget: number;
}) => input.initialStageActive && input.answeredStatementCount >= input.progressTarget;

const answerMatchesCard = (answer: ConversationAnswer, card: ConversationCard) =>
	answer.kind === card.kind;

const channelMaxLength = 200;

export const normalizeAttributionChannel = (value: string | null | undefined) =>
	value?.trim().slice(0, channelMaxLength).trim() || null;

const loadParticipantAttribution = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	participantId: string
) => {
	const [attribution] = await database
		.select({
			sourceId: conversationParticipantAttributions.sourceId,
			channel: conversationParticipantAttributions.channel
		})
		.from(conversationParticipantAttributions)
		.where(
			and(
				eq(conversationParticipantAttributions.organizationId, organizationId),
				eq(conversationParticipantAttributions.conversationId, conversationId),
				eq(conversationParticipantAttributions.participantId, participantId)
			)
		)
		.limit(1);
	return attribution ?? { sourceId: null, channel: null };
};

const normalizeAnswerForFingerprint = (answer: ConversationAnswer): ConversationAnswer => {
	switch (answer.kind) {
		case 'single-select':
			return answer.otherText === undefined
				? answer
				: { ...answer, otherText: answer.otherText.trim() };
		case 'multiple-select':
			return {
				...answer,
				values: [...answer.values].sort(),
				...(answer.otherText === undefined ? {} : { otherText: answer.otherText.trim() })
			};
		case 'short-text':
		case 'long-text':
		case 'email': {
			const value = answer.value?.trim() || null;
			return { ...answer, value };
		}
		default:
			return answer;
	}
};

const fingerprintAnswer = async (answer: ConversationAnswer) => {
	const bytes = new TextEncoder().encode(JSON.stringify(normalizeAnswerForFingerprint(answer)));
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

export const createParticipantConversationRepository = (
	database: OrganizationDb,
	translationService: TextTranslationService = createTextTranslationService(),
	moderationService: StatementModerationService = createStatementModerationService()
) => ({
	async findConversation(
		organizationId: string,
		conversationSlug: string,
		options?: { includeVotingContent?: boolean; includeReportContent?: boolean }
	) {
		const [conversation] = await database
			.select({
				id: conversations.id,
				organizationId: conversations.organizationId,
				slug: conversations.slug,
				title: conversations.title,
				coverImage: conversations.coverImage,
				accessMode: conversations.accessMode,
				authenticationRequired: conversations.authenticationRequired,
				participantStatementsEnabled: conversations.participantStatementsEnabled,
				pendingStatementsVisible: conversations.pendingStatementsVisible,
				butterflyEnabled: conversations.butterflyEnabled,
				status: conversations.status,
				defaultLanguage: conversations.defaultLanguage,
				additionalLanguages: conversations.additionalLanguages,
				votingButtons: conversations.votingButtons,
				initialVoteTarget: conversations.initialVoteTarget,
				createdAt: conversations.createdAt
			})
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, organizationId),
					eq(conversations.slug, conversationSlug)
				)
			)
			.limit(1);
		if (!conversation) return undefined;
		const includedSurfaces = [
			...(options?.includeVotingContent === true ? (['voting'] as const) : []),
			...(options?.includeReportContent === true ? (['report'] as const) : [])
		];
		if (includedSurfaces.length === 0) {
			return { ...conversation, votingContent: {}, reportContent: {} };
		}
		const contentRows = await database
			.select({
				surface: conversationSurfaceContent.surface,
				language: conversationSurfaceContent.language,
				headerMarkdown: conversationSurfaceContent.headerMarkdown,
				footerMarkdown: conversationSurfaceContent.footerMarkdown
			})
			.from(conversationSurfaceContent)
			.where(
				and(
					eq(conversationSurfaceContent.organizationId, organizationId),
					eq(conversationSurfaceContent.conversationId, conversation.id),
					inArray(conversationSurfaceContent.surface, includedSurfaces)
				)
			);
		return {
			...conversation,
			votingContent: Object.fromEntries(
				contentRows
					.filter(({ surface }) => surface === 'voting')
					.map(({ language, headerMarkdown, footerMarkdown }) => [
						language,
						{ headerMarkdown, footerMarkdown }
					])
			),
			reportContent: Object.fromEntries(
				contentRows
					.filter(({ surface }) => surface === 'report')
					.map(({ language, headerMarkdown, footerMarkdown }) => [
						language,
						{ headerMarkdown, footerMarkdown }
					])
			)
		};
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
			if (existing) return { id: existing.id, created: false };
		}

		const participantId = identity.participantId ?? `participant_${crypto.randomUUID()}`;
		const [inserted] = await database
			.insert(participants)
			.values({
				id: participantId,
				organizationId,
				memberId: identity.memberId ?? null,
				status: identity.memberId ? 'active' : 'anonymous',
				linkedAt: identity.memberId ? new Date() : null
			})
			.onConflictDoNothing()
			.returning({ id: participants.id });

		if (identity.memberId) {
			const [participant] = await database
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
			if (!participant) throw new Error('Participant could not be resolved');
			return { id: participant.id, created: inserted?.id === participant.id };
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
		return { id: anonymousParticipant.id, created: Boolean(inserted) };
	},

	async ensureConversationAttribution(
		organizationId: string,
		conversationId: string,
		participantId: string,
		hints: {
			sourceSlug?: string | null;
			channel?: string | null;
			participantCreated?: boolean;
		} = {}
	) {
		const source = await createParticipantSourceResolver(database).resolveActive(
			organizationId,
			hints.sourceSlug
		);
		await database
			.insert(conversationParticipantAttributions)
			.values({
				organizationId,
				conversationId,
				participantId,
				sourceId: source?.id ?? null,
				channel: normalizeAttributionChannel(hints.channel),
				participantCreated: hints.participantCreated ?? false
			})
			.onConflictDoNothing();

		const [attribution] = await database
			.select({
				sourceId: conversationParticipantAttributions.sourceId,
				channel: conversationParticipantAttributions.channel,
				firstEnteredAt: conversationParticipantAttributions.firstEnteredAt
			})
			.from(conversationParticipantAttributions)
			.where(
				and(
					eq(conversationParticipantAttributions.organizationId, organizationId),
					eq(conversationParticipantAttributions.conversationId, conversationId),
					eq(conversationParticipantAttributions.participantId, participantId)
				)
			)
			.limit(1);
		if (!attribution) throw new Error('Conversation attribution could not be resolved');
		return attribution;
	},

	async createParticipantStatement(
		conversation: ResolvedParticipantConversation,
		participantId: string,
		body: string,
		author?: { name: string; avatarUrl: string | null }
	) {
		const parsedBody = statementBodySchema.safeParse(body);
		if (!parsedBody.success) return undefined;
		body = parsedBody.data;

		const [enabledConversation] = await database
			.select({ id: conversations.id })
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, conversation.organizationId),
					eq(conversations.id, conversation.id),
					eq(conversations.status, 'open'),
					eq(conversations.participantStatementsEnabled, true)
				)
			)
			.limit(1);
		if (!enabledConversation) return undefined;

		const localized = await translationService.prepareText({
			text: body,
			fallbackLanguage: conversation.defaultLanguage,
			targetLanguages: [conversation.defaultLanguage, ...conversation.additionalLanguages]
		});

		// The provider call happens before persistence. Recheck mutable conversation state so a
		// statement is not accepted after submissions were disabled while translation was running.
		const [stillEnabled] = await database
			.select({ id: conversations.id })
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, conversation.organizationId),
					eq(conversations.id, conversation.id),
					eq(conversations.status, 'open'),
					eq(conversations.participantStatementsEnabled, true)
				)
			)
			.limit(1);
		if (!stillEnabled) return undefined;

		const attribution = await loadParticipantAttribution(
			database,
			conversation.organizationId,
			conversation.id,
			participantId
		);
		const id = crypto.randomUUID();
		const voteId = crypto.randomUUID();
		const occurredAt = new Date();
		const expiresAt = new Date(occurredAt.getTime() + 5 * 60 * 1000);
		const nextVoteVersion = sql<number>`(
			select ${conversations.voteVersion} + 1
			from ${conversations}
			where ${conversations.organizationId} = ${conversation.organizationId}
				and ${conversations.id} = ${conversation.id}
		)`;
		const nextAnalysisInputVersion = sql<number>`(
			select ${conversations.analysisInputVersion} + 1
			from ${conversations}
			where ${conversations.organizationId} = ${conversation.organizationId}
				and ${conversations.id} = ${conversation.id}
		)`;
		const analysisRequest = requestConversationAnalysis(database, {
			organizationId: conversation.organizationId,
			conversationId: conversation.id,
			targetInputVersion: nextAnalysisInputVersion,
			targetVoteVersion: nextVoteVersion,
			reason: 'vote-window',
			requestedAt: occurredAt
		});
		const statementInsert = database.insert(statements).values({
			id,
			organizationId: conversation.organizationId,
			conversationId: conversation.id,
			participantId,
			sourceId: attribution.sourceId,
			channel: attribution.channel,
			body,
			originalLanguage: localized.originalLanguage,
			authorName: author?.name ?? null,
			authorAvatarUrl: author?.avatarUrl ?? null,
			status: 'draft',
			createdAt: occurredAt,
			updatedAt: occurredAt
		});
		const translationInserts = localized.translations.map((translation) =>
			database.insert(statementTranslations).values({
				id: crypto.randomUUID(),
				organizationId: conversation.organizationId,
				conversationId: conversation.id,
				statementId: id,
				language: translation.language,
				label: getLanguageDisplayName(translation.language, translation.language),
				body: translation.text,
				createdAt: occurredAt
			})
		);
		const eventInsert = createOrganizationEventInsert(database, {
			organizationId: conversation.organizationId,
			conversationId: conversation.id,
			actorType: 'participant',
			actorId: participantId,
			eventType: 'statement.submitted',
			subjectType: 'statement',
			subjectId: id,
			data: {
				statement: {
					body,
					originalLanguage: localized.originalLanguage,
					translationLanguages: localized.translations.map((translation) => translation.language),
					status: 'draft'
				}
			},
			occurredAt
		});
		await database.batch([
			statementInsert,
			...translationInserts,
			eventInsert,
			database.insert(votes).values({
				id: voteId,
				organizationId: conversation.organizationId,
				conversationId: conversation.id,
				participantId,
				statementId: id,
				value: 'agree',
				voteVersion: nextVoteVersion,
				idempotencyKey: voteId,
				castAt: occurredAt
			}),
			analysisRequest.mutation,
			database
				.update(conversations)
				.set({
					voteVersion: sql`${conversations.voteVersion} + 1`,
					analysisInputVersion: sql`${conversations.analysisInputVersion} + 1`
				})
				.where(
					and(
						eq(conversations.organizationId, conversation.organizationId),
						eq(conversations.id, conversation.id),
						eq(conversations.status, 'open')
					)
				),
			database
				.insert(conversationParticipantActivity)
				.values({
					organizationId: conversation.organizationId,
					conversationId: conversation.id,
					participantId,
					lastVotedAt: occurredAt,
					expiresAt
				})
				.onConflictDoUpdate({
					target: [
						conversationParticipantActivity.organizationId,
						conversationParticipantActivity.conversationId,
						conversationParticipantActivity.participantId
					],
					set: { lastVotedAt: occurredAt, expiresAt }
				})
		]);
		await finalizeConversationAnalysisRequest(
			database,
			analysisRequest,
			{
				organizationId: conversation.organizationId,
				conversationId: conversation.id
			},
			getRequestEvent().platform?.env
		);
		// Advisory AI moderation runs in the background and never blocks the submission.
		scheduleStatementModeration(() =>
			assessAndStoreStatementModeration(database, moderationService, {
				organizationId: conversation.organizationId,
				conversationId: conversation.id,
				statementId: id,
				text: body,
				language: localized.originalLanguage,
				conversationTitle: conversation.title
			})
		);
		await this.detectRapidVoting(conversation, participantId);
		return {
			id,
			originalLanguage: localized.originalLanguage,
			translationLanguages: localized.translations.map((translation) => translation.language)
		};
	},

	async getState(
		conversation: ResolvedParticipantConversation,
		participantId: string,
		options?: { permanentUser?: boolean }
	): Promise<ConversationVotingState> {
		const participantRows = await database
			.select({ id: participants.id })
			.from(participants)
			.where(
				and(
					eq(participants.organizationId, conversation.organizationId),
					or(eq(participants.id, participantId), eq(participants.mergedIntoId, participantId))
				)
			);
		const participantIds = participantRows.map(({ id }) => id);
		if (!participantIds.includes(participantId)) participantIds.unshift(participantId);
		const participantVoteCondition = inArray(votes.participantId, participantIds);
		const participantSubmissionCondition = inArray(
			conversationCardSubmissions.participantId,
			participantIds
		);
		const eligibleStatementStatus = conversation.pendingStatementsVisible
			? sql`${statements.status} in ('draft', 'published')`
			: eq(statements.status, 'published');
		const [activity, activeAbuseIncident] = await Promise.all([
			database
				.select({
					availableStatementCount: sql<number>`(
						select count(*) from ${statements}
						where ${statements.organizationId} = ${conversation.organizationId}
							and ${statements.conversationId} = ${conversation.id}
							and ${eligibleStatementStatus}
					)`,
					answeredStatementCount: sql<number>`(
						select count(distinct ${votes.statementId}) from ${votes}
						where ${votes.organizationId} = ${conversation.organizationId}
							and ${votes.conversationId} = ${conversation.id}
							and ${participantVoteCondition}
					)`,
					answeredFlowCount: sql<number>`(
						select count(distinct ${conversationCardSubmissions.subjectId})
						from ${conversationCardSubmissions}
						where ${conversationCardSubmissions.organizationId} = ${conversation.organizationId}
							and ${conversationCardSubmissions.conversationId} = ${conversation.id}
							and ${participantSubmissionCondition}
							and ${conversationCardSubmissions.subjectType} = 'flow-card'
					)`,
					hasPublishedAnalysis: sql<number>`(
						exists (
							select 1 from ${conversationAnalysisPublications}
							where ${conversationAnalysisPublications.organizationId} = ${conversation.organizationId}
								and ${conversationAnalysisPublications.conversationId} = ${conversation.id}
						)
					)`,
					initialStageActive: sql<number>`(
						exists (
							select 1 from ${conversationFlowCards}
							where ${conversationFlowCards.organizationId} = ${conversation.organizationId}
								and ${conversationFlowCards.conversationId} = ${conversation.id}
								and ${conversationFlowCards.status} = 'active'
								and ${conversationFlowCards.kind} = 'cluster-result'
						)
						and not exists (
							select 1 from ${conversationCardSubmissions}
							where ${conversationCardSubmissions.organizationId} = ${conversation.organizationId}
								and ${conversationCardSubmissions.conversationId} = ${conversation.id}
								and ${participantSubmissionCondition}
								and ${conversationCardSubmissions.subjectType} = 'flow-card'
								and ${conversationCardSubmissions.subjectId} in (
									select ${conversationFlowCards.id} from ${conversationFlowCards}
									where ${conversationFlowCards.organizationId} = ${conversation.organizationId}
										and ${conversationFlowCards.conversationId} = ${conversation.id}
										and ${conversationFlowCards.status} = 'active'
										and ${conversationFlowCards.kind} = 'cluster-result'
								)
						)
					)`
				})
				.from(conversations)
				.where(
					and(
						eq(conversations.organizationId, conversation.organizationId),
						eq(conversations.id, conversation.id)
					)
				)
				.limit(1)
				.then((rows) => rows[0]),
			database
				.select({ blockedUntil: voteAbuseIncidents.blockedUntil })
				.from(voteAbuseIncidents)
				.where(
					and(
						eq(voteAbuseIncidents.organizationId, conversation.organizationId),
						eq(voteAbuseIncidents.conversationId, conversation.id),
						inArray(voteAbuseIncidents.participantId, participantIds),
						gt(voteAbuseIncidents.blockedUntil, timestampMsValue(new Date()))
					)
				)
				.orderBy(desc(voteAbuseIncidents.blockedUntil))
				.limit(1)
				.then((rows) => rows[0] ?? null)
		]);

		if (!activity) throw new Error('Conversation voting activity could not be resolved');

		const summary = { id: conversation.id, title: conversation.title };
		const availableStatementCount = Number(activity.availableStatementCount);
		const answeredStatementCount = Number(activity.answeredStatementCount);
		const answeredFlowCount = Number(activity.answeredFlowCount);
		const initialStageActive = Boolean(activity.initialStageActive);
		const progressTarget = initialStageActive
			? Math.min(conversation.initialVoteTarget, availableStatementCount)
			: availableStatementCount;
		const progress = {
			completed: Math.min(answeredStatementCount, progressTarget),
			visible: initialStageActive,
			target: progressTarget,
			available: availableStatementCount
		};
		const clusterResult = { status: 'unavailable' as const };
		const buildStatementCard = async (statement: SelectedStatement): Promise<ConversationCard> => {
			const translations = await database
				.select({
					language: statementTranslations.language,
					label: statementTranslations.label,
					body: statementTranslations.body
				})
				.from(statementTranslations)
				.where(
					and(
						eq(statementTranslations.organizationId, conversation.organizationId),
						eq(statementTranslations.conversationId, conversation.id),
						eq(statementTranslations.statementId, statement.id)
					)
				)
				.orderBy(asc(statementTranslations.language));
			const originalLanguage =
				canonicalizeLanguage(statement.originalLanguage) ?? conversation.defaultLanguage;
			const availableLanguages = [
				originalLanguage,
				...translations.map((translation) => translation.language)
			];
			const displayedLanguage = selectPreferredLanguage(
				conversation.preferredLanguages ?? [],
				availableLanguages,
				originalLanguage
			);
			return {
				kind: 'statement',
				cardInstanceId: statement.id,
				statement: {
					text: statement.body,
					attribution: statement.authorName ?? '',
					avatarUrl: statement.authorAvatarUrl ?? undefined
				},
				...(conversation.votingButtons
					? {
							votingButtons: {
								...conversation.votingButtons,
								defaultLanguage: conversation.defaultLanguage
							}
						}
					: {}),
				...(translations.length
					? {
							translation: {
								displayedLanguage,
								originalLanguage,
								languages: [
									{
										language: originalLanguage,
										label: getLanguageDisplayName(originalLanguage, displayedLanguage),
										text: statement.body,
										isOriginal: true
									},
									...translations.map((translation) => ({
										language: translation.language,
										label: translation.label,
										text: translation.body
									}))
								]
							}
						}
					: {})
			};
		};

		if (conversation.status !== 'open') {
			return {
				status: 'completed',
				conversation: summary,
				progress,
				clusterResult,
				reason: 'conversation-closed'
			};
		}

		if (activeAbuseIncident) {
			return {
				status: 'interrupted',
				conversation: summary,
				progress,
				clusterResult,
				interruption: {
					reason: 'spam-protection',
					title: 'Voting paused',
					message: 'You voted unusually quickly. Please wait a moment before continuing.',
					retryAt: activeAbuseIncident.blockedUntil.toISOString(),
					action: 'retry'
				}
			};
		}

		const sequenceIndex = answeredStatementCount + answeredFlowCount;
		const [fixedStatement, fixedFlow] = await Promise.all([
			database
				.select({
					id: statements.id,
					body: statements.body,
					originalLanguage: statements.originalLanguage,
					authorName: statements.authorName,
					authorAvatarUrl: statements.authorAvatarUrl,
					position: statements.position
				})
				.from(statements)
				.leftJoin(
					votes,
					and(
						eq(votes.organizationId, statements.organizationId),
						eq(votes.conversationId, statements.conversationId),
						participantVoteCondition,
						eq(votes.statementId, statements.id)
					)
				)
				.where(
					and(
						eq(statements.organizationId, conversation.organizationId),
						eq(statements.conversationId, conversation.id),
						eligibleStatementStatus,
						eq(statements.position, sequenceIndex),
						isNull(votes.id)
					)
				)
				.limit(1)
				.then((rows) => rows[0] ?? null),
			database
				.select({
					id: conversationFlowCards.id,
					kind: conversationFlowCards.kind,
					config: conversationFlowCards.config
				})
				.from(conversationFlowCards)
				.leftJoin(
					conversationCardSubmissions,
					and(
						eq(conversationCardSubmissions.organizationId, conversationFlowCards.organizationId),
						eq(conversationCardSubmissions.conversationId, conversationFlowCards.conversationId),
						participantSubmissionCondition,
						eq(conversationCardSubmissions.subjectType, 'flow-card'),
						eq(conversationCardSubmissions.subjectId, conversationFlowCards.id)
					)
				)
				.where(
					and(
						eq(conversationFlowCards.organizationId, conversation.organizationId),
						eq(conversationFlowCards.conversationId, conversation.id),
						eq(conversationFlowCards.status, 'active'),
						eq(conversationFlowCards.position, sequenceIndex),
						options?.permanentUser ? ne(conversationFlowCards.kind, 'sign-in') : undefined,
						isNull(conversationCardSubmissions.id)
					)
				)
				.limit(1)
				.then((rows) => rows[0] ?? null)
		]);

		const selectUnansweredStatement = async (positioned: 'unpositioned' | 'positioned') => {
			const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
			const unansweredPool = database
				.select({
					id: statements.id,
					body: statements.body,
					originalLanguage: statements.originalLanguage,
					authorName: statements.authorName,
					authorAvatarUrl: statements.authorAvatarUrl,
					position: statements.position,
					rn: sql<number>`row_number() over (order by ${statements.id})`.as('rn'),
					total: sql<number>`count(*) over ()`.as('total')
				})
				.from(statements)
				.leftJoin(
					votes,
					and(
						eq(votes.organizationId, statements.organizationId),
						eq(votes.conversationId, statements.conversationId),
						participantVoteCondition,
						eq(votes.statementId, statements.id)
					)
				)
				.where(
					and(
						eq(statements.organizationId, conversation.organizationId),
						eq(statements.conversationId, conversation.id),
						eligibleStatementStatus,
						positioned === 'unpositioned'
							? isNull(statements.position)
							: isNotNull(statements.position),
						isNull(votes.id)
					)
				)
				.as('unanswered_pool');
			const [selected] = await database
				.select({
					id: unansweredPool.id,
					body: unansweredPool.body,
					originalLanguage: unansweredPool.originalLanguage,
					authorName: unansweredPool.authorName,
					authorAvatarUrl: unansweredPool.authorAvatarUrl,
					position: unansweredPool.position
				})
				.from(unansweredPool)
				.where(sql`${unansweredPool.rn} = ((${seed} % greatest(${unansweredPool.total}, 1)) + 1)`)
				.limit(1);
			return selected ?? null;
		};

		let card: ConversationCard | null = null;
		if (fixedStatement) {
			card = await buildStatementCard(fixedStatement);
		} else if (fixedFlow) {
			card = conversationCardSchema.parse({
				...fixedFlow.config,
				kind: fixedFlow.kind,
				cardInstanceId: fixedFlow.id
			});
		} else if (
			shouldOfferClusterResultCutover({
				initialStageActive,
				answeredStatementCount,
				progressTarget
			})
		) {
			const [cutover] = await database
				.select({
					id: conversationFlowCards.id,
					kind: conversationFlowCards.kind,
					config: conversationFlowCards.config
				})
				.from(conversationFlowCards)
				.leftJoin(
					conversationCardSubmissions,
					and(
						eq(conversationCardSubmissions.organizationId, conversationFlowCards.organizationId),
						eq(conversationCardSubmissions.conversationId, conversationFlowCards.conversationId),
						participantSubmissionCondition,
						eq(conversationCardSubmissions.subjectType, 'flow-card'),
						eq(conversationCardSubmissions.subjectId, conversationFlowCards.id)
					)
				)
				.where(
					and(
						eq(conversationFlowCards.organizationId, conversation.organizationId),
						eq(conversationFlowCards.conversationId, conversation.id),
						eq(conversationFlowCards.status, 'active'),
						eq(conversationFlowCards.kind, 'cluster-result'),
						isNull(conversationCardSubmissions.id)
					)
				)
				.orderBy(
					asc(conversationFlowCards.position),
					asc(conversationFlowCards.createdAt),
					asc(conversationFlowCards.id)
				)
				.limit(1);
			if (cutover) {
				card = conversationCardSchema.parse({
					...cutover.config,
					kind: cutover.kind,
					cardInstanceId: cutover.id
				});
			}
		} else if (progress.completed < progress.target) {
			let selected: SelectedStatement | null = await createAnalysisResultRepository(
				database
			).findNextStatement(
				conversation.organizationId,
				conversation.id,
				participantIds,
				answeredStatementCount,
				conversation.pendingStatementsVisible
			);

			selected ??= await selectUnansweredStatement('unpositioned');
			selected ??= await selectUnansweredStatement('positioned');
			if (selected) card = await buildStatementCard(selected);
		} else {
			const [endingFlow] = await database
				.select({
					id: conversationFlowCards.id,
					kind: conversationFlowCards.kind,
					config: conversationFlowCards.config
				})
				.from(conversationFlowCards)
				.leftJoin(
					conversationCardSubmissions,
					and(
						eq(conversationCardSubmissions.organizationId, conversationFlowCards.organizationId),
						eq(conversationCardSubmissions.conversationId, conversationFlowCards.conversationId),
						participantSubmissionCondition,
						eq(conversationCardSubmissions.subjectType, 'flow-card'),
						eq(conversationCardSubmissions.subjectId, conversationFlowCards.id)
					)
				)
				.where(
					and(
						eq(conversationFlowCards.organizationId, conversation.organizationId),
						eq(conversationFlowCards.conversationId, conversation.id),
						eq(conversationFlowCards.status, 'active'),
						isNull(conversationFlowCards.position),
						options?.permanentUser ? ne(conversationFlowCards.kind, 'sign-in') : undefined,
						isNull(conversationCardSubmissions.id)
					)
				)
				.orderBy(asc(conversationFlowCards.createdAt), asc(conversationFlowCards.id))
				.limit(1);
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

	async getClusterState(organizationId: string, conversationId: string) {
		const [state] = await database
			.select({
				status: conversationClusterStates.status,
				revision: conversationClusterStates.revision,
				targetVoteVersion: conversationClusterStates.targetVoteVersion,
				publishedVoteVersion: conversationClusterStates.publishedVoteVersion,
				startedAt: conversationClusterStates.startedAt,
				completedAt: conversationClusterStates.completedAt,
				errorMessage: conversationClusterStates.errorMessage,
				updatedAt: conversationClusterStates.updatedAt
			})
			.from(conversationClusterStates)
			.where(
				and(
					eq(conversationClusterStates.organizationId, organizationId),
					eq(conversationClusterStates.conversationId, conversationId)
				)
			)
			.limit(1);
		return state ?? null;
	},

	async getParticipantClusterAssignment(
		organizationId: string,
		conversationId: string,
		participantId: string
	) {
		const [assignment] = await database
			.select({
				voteVersion: participantClusterAssignments.voteVersion,
				clusterId: participantClusterAssignments.clusterId,
				clusterLabel: participantClusterAssignments.clusterLabel,
				clusterSummary: participantClusterAssignments.clusterSummary,
				participantCount: participantClusterAssignments.participantCount,
				generatedAt: participantClusterAssignments.generatedAt
			})
			.from(participantClusterAssignments)
			.where(
				and(
					eq(participantClusterAssignments.organizationId, organizationId),
					eq(participantClusterAssignments.conversationId, conversationId),
					eq(participantClusterAssignments.participantId, participantId)
				)
			)
			.limit(1);
		return assignment ?? null;
	},

	async countActiveParticipants(organizationId: string, conversationId: string, now = new Date()) {
		const [result] = await database
			.select({ count: sql<number>`count(*)` })
			.from(conversationParticipantActivity)
			.where(
				and(
					eq(conversationParticipantActivity.organizationId, organizationId),
					eq(conversationParticipantActivity.conversationId, conversationId),
					gt(conversationParticipantActivity.expiresAt, timestampMsValue(now))
				)
			);
		return Number(result?.count ?? 0);
	},

	async updateClusterState(
		organizationId: string,
		conversationId: string,
		update: ConversationClusterStateUpdate
	) {
		const now = new Date();
		const values = {
			organizationId,
			conversationId,
			status: update.status,
			revision: 1,
			targetVoteVersion:
				update.status === 'processing' || update.status === 'failed'
					? (update.targetVoteVersion ?? null)
					: null,
			publishedVoteVersion: update.status === 'ready' ? update.publishedVoteVersion : null,
			startedAt: update.status === 'processing' ? (update.startedAt ?? now) : null,
			completedAt:
				update.status === 'ready' || update.status === 'failed'
					? (update.completedAt ?? now)
					: null,
			errorMessage: update.status === 'failed' ? update.errorMessage : null,
			updatedAt: now
		};
		await database
			.insert(conversationClusterStates)
			.values(values)
			.onConflictDoUpdate({
				target: [
					conversationClusterStates.organizationId,
					conversationClusterStates.conversationId
				],
				set: {
					...values,
					revision: sql`${conversationClusterStates.revision} + 1`
				}
			});
		return this.getClusterState(organizationId, conversationId);
	},

	async upsertParticipantClusterAssignment(
		organizationId: string,
		conversationId: string,
		assignment: ParticipantClusterAssignmentInput
	) {
		await database
			.insert(participantClusterAssignments)
			.values({
				id: crypto.randomUUID(),
				organizationId,
				conversationId,
				participantId: assignment.participantId,
				voteVersion: assignment.voteVersion,
				clusterId: assignment.clusterId,
				clusterLabel: assignment.clusterLabel,
				clusterSummary: assignment.clusterSummary ?? null,
				participantCount: assignment.participantCount ?? null,
				generatedAt: assignment.generatedAt ?? new Date()
			})
			.onConflictDoUpdate({
				target: [
					participantClusterAssignments.organizationId,
					participantClusterAssignments.conversationId,
					participantClusterAssignments.participantId
				],
				set: {
					voteVersion: assignment.voteVersion,
					clusterId: assignment.clusterId,
					clusterLabel: assignment.clusterLabel,
					clusterSummary: assignment.clusterSummary ?? null,
					participantCount: assignment.participantCount ?? null,
					generatedAt: assignment.generatedAt ?? new Date()
				}
			});
	},

	async detectRapidVoting(
		conversation: ResolvedParticipantConversation,
		participantId: string,
		detectedAt = new Date()
	) {
		const recentVotes = await database
			.select({ id: votes.id, castAt: votes.castAt })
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
					eq(votes.organizationId, conversation.organizationId),
					eq(votes.conversationId, conversation.id),
					eq(votes.participantId, participantId),
					isNull(voteInvalidations.voteId)
				)
			)
			.orderBy(desc(votes.castAt), desc(votes.id))
			.limit(RAPID_VOTE_THRESHOLD);

		if (!isRapidVotingWindow(recentVotes.map((vote) => vote.castAt))) return false;

		const incidentId = crypto.randomUUID();
		const incidentInsert = database.insert(voteAbuseIncidents).values({
			id: incidentId,
			organizationId: conversation.organizationId,
			conversationId: conversation.id,
			participantId,
			kind: 'rapid_voting',
			detectedAt,
			blockedUntil: new Date(detectedAt.getTime() + RAPID_VOTE_COOLDOWN_MS)
		});
		const nextAnalysisInputVersion = sql<number>`(
			select ${conversations.analysisInputVersion} + 1
			from ${conversations}
			where ${conversations.organizationId} = ${conversation.organizationId}
				and ${conversations.id} = ${conversation.id}
		)`;
		const invalidationInserts = recentVotes.map((vote) =>
			database.insert(voteInvalidations).values({
				voteId: vote.id,
				organizationId: conversation.organizationId,
				conversationId: conversation.id,
				reason: 'rapid_voting',
				abuseIncidentId: incidentId,
				analysisInputVersion: nextAnalysisInputVersion
			})
		);
		const analysisRequest = requestConversationAnalysis(database, {
			organizationId: conversation.organizationId,
			conversationId: conversation.id,
			targetInputVersion: nextAnalysisInputVersion,
			targetVoteVersion: sql`(
				select ${conversations.voteVersion}
				from ${conversations}
				where ${conversations.organizationId} = ${conversation.organizationId}
					and ${conversations.id} = ${conversation.id}
			)`,
			reason: 'vote-window',
			requestedAt: detectedAt
		});
		const advanceAnalysisInputVersion = database
			.update(conversations)
			.set({ analysisInputVersion: sql`${conversations.analysisInputVersion} + 1` })
			.where(
				and(
					eq(conversations.organizationId, conversation.organizationId),
					eq(conversations.id, conversation.id)
				)
			);

		try {
			await database.batch([
				incidentInsert,
				...invalidationInserts,
				analysisRequest.mutation,
				advanceAnalysisInputVersion
			]);
		} catch (cause) {
			// Concurrent submissions can detect the same window. The winning atomic batch owns it.
			const [activeIncident] = await database
				.select({ id: voteAbuseIncidents.id })
				.from(voteAbuseIncidents)
				.where(
					and(
						eq(voteAbuseIncidents.organizationId, conversation.organizationId),
						eq(voteAbuseIncidents.conversationId, conversation.id),
						eq(voteAbuseIncidents.participantId, participantId),
						gt(voteAbuseIncidents.blockedUntil, timestampMsValue(detectedAt))
					)
				)
				.limit(1);
			if (activeIncident) return true;
			throw cause;
		}

		await finalizeConversationAnalysisRequest(
			database,
			analysisRequest,
			{
				organizationId: conversation.organizationId,
				conversationId: conversation.id
			},
			getRequestEvent().platform?.env
		);
		return true;
	},

	async submit(
		conversation: ResolvedParticipantConversation,
		participantId: string,
		submission: CardSubmission,
		options?: { permanentUser?: boolean }
	): Promise<SubmitConversationCardResult> {
		const fingerprint = await fingerprintAnswer(submission.answer);
		const current = await traced('conversation.getState.current', 'db', () =>
			this.getState(conversation, participantId, options)
		);
		const participantRows = await database
			.select({ id: participants.id })
			.from(participants)
			.where(
				and(
					eq(participants.organizationId, conversation.organizationId),
					or(eq(participants.id, participantId), eq(participants.mergedIntoId, participantId))
				)
			);
		const participantIds = participantRows.map(({ id }) => id);
		if (!participantIds.includes(participantId)) participantIds.unshift(participantId);
		const hasAcceptedReceipt = async () => {
			const [receipt] = await database
				.select({ id: conversationCardSubmissions.id })
				.from(conversationCardSubmissions)
				.where(
					and(
						eq(conversationCardSubmissions.organizationId, conversation.organizationId),
						eq(conversationCardSubmissions.conversationId, conversation.id),
						inArray(conversationCardSubmissions.participantId, participantIds),
						eq(conversationCardSubmissions.id, submission.submissionId),
						eq(
							conversationCardSubmissions.subjectType,
							submission.answer.kind === 'statement' ? 'statement' : 'flow-card'
						),
						eq(conversationCardSubmissions.subjectId, submission.cardInstanceId),
						eq(conversationCardSubmissions.answerFingerprint, fingerprint)
					)
				)
				.limit(1);
			return !!receipt;
		};
		// A committed submission can already have advanced the state read above.
		// Recognize its exact receipt before applying current-card eligibility checks.
		if (await hasAcceptedReceipt()) {
			return {
				state: await this.getState(conversation, participantId, options),
				disposition: 'replayed'
			};
		}
		const stale = async () => {
			const state = await this.getState(conversation, participantId, options);
			return {
				state,
				disposition: 'recovered' as const,
				notice: {
					code: 'stale-card' as const,
					tone: 'info' as const,
					message: 'That card is no longer current. We moved you to the next one.'
				}
			};
		};
		if (current.status !== 'active') return stale();
		const statementVote =
			submission.answer.kind === 'statement' && current.card.kind === 'statement';
		if (!statementVote && current.card.cardInstanceId !== submission.cardInstanceId) {
			return stale();
		}
		if (statementVote) {
			const eligibleStatementStatus = conversation.pendingStatementsVisible
				? sql`${statements.status} in ('draft', 'published')`
				: eq(statements.status, 'published');
			const [eligible] = await database
				.select({ id: statements.id })
				.from(statements)
				.leftJoin(
					votes,
					and(
						eq(votes.organizationId, statements.organizationId),
						eq(votes.conversationId, statements.conversationId),
						inArray(votes.participantId, participantIds),
						eq(votes.statementId, statements.id)
					)
				)
				.where(
					and(
						eq(statements.organizationId, conversation.organizationId),
						eq(statements.conversationId, conversation.id),
						eq(statements.id, submission.cardInstanceId),
						eligibleStatementStatus,
						isNull(votes.id)
					)
				)
				.limit(1);
			if (!eligible) return stale();
		}
		if (!answerMatchesCard(submission.answer, current.card)) {
			return {
				state: current,
				disposition: 'recovered',
				validationError: {
					code: 'answer-mismatch',
					message: 'The answer does not match the current card.'
				}
			};
		}

		const flowValidation =
			current.card.kind === 'statement' || submission.answer.kind === 'statement'
				? undefined
				: validateFlowCardAnswer(current.card, submission.answer);
		if (flowValidation && !flowValidation.valid) {
			return {
				state: current,
				disposition: 'recovered',
				validationError: {
					code: flowValidation.code,
					message: flowValidation.message,
					...(flowValidation.count === undefined ? {} : { count: flowValidation.count })
				}
			};
		}

		const attribution = await loadParticipantAttribution(
			database,
			conversation.organizationId,
			conversation.id,
			participantId
		);
		const receipt = database.insert(conversationCardSubmissions).values({
			id: submission.submissionId,
			organizationId: conversation.organizationId,
			conversationId: conversation.id,
			participantId,
			subjectType: submission.answer.kind === 'statement' ? 'statement' : 'flow-card',
			sourceId: attribution.sourceId,
			channel: attribution.channel,
			subjectId: submission.cardInstanceId,
			answerFingerprint: fingerprint
		});

		try {
			if (current.card.kind === 'statement' && submission.answer.kind === 'statement') {
				const votedAt = new Date();
				const expiresAt = new Date(votedAt.getTime() + 5 * 60 * 1000);
				const nextVoteVersion = sql<number>`(
					select ${conversations.voteVersion} + 1
					from ${conversations}
					where ${conversations.organizationId} = ${conversation.organizationId}
						and ${conversations.id} = ${conversation.id}
				)`;
				const nextAnalysisInputVersion = sql<number>`(
					select ${conversations.analysisInputVersion} + 1
					from ${conversations}
					where ${conversations.organizationId} = ${conversation.organizationId}
						and ${conversations.id} = ${conversation.id}
				)`;
				const analysisRequest = requestConversationAnalysis(database, {
					organizationId: conversation.organizationId,
					conversationId: conversation.id,
					targetInputVersion: nextAnalysisInputVersion,
					targetVoteVersion: nextVoteVersion,
					reason: 'vote-window',
					requestedAt: votedAt
				});
				await database.batch([
					receipt,
					database.insert(votes).values({
						id: crypto.randomUUID(),
						organizationId: conversation.organizationId,
						conversationId: conversation.id,
						participantId,
						statementId: submission.cardInstanceId,
						value: submission.answer.value,
						voteVersion: nextVoteVersion,
						idempotencyKey: submission.submissionId
					}),
					analysisRequest.mutation,
					database
						.update(conversations)
						.set({
							voteVersion: sql`${conversations.voteVersion} + 1`,
							analysisInputVersion: sql`${conversations.analysisInputVersion} + 1`
						})
						.where(
							and(
								eq(conversations.organizationId, conversation.organizationId),
								eq(conversations.id, conversation.id),
								eq(conversations.status, 'open')
							)
						),
					database
						.insert(conversationParticipantActivity)
						.values({
							organizationId: conversation.organizationId,
							conversationId: conversation.id,
							participantId,
							lastVotedAt: votedAt,
							expiresAt
						})
						.onConflictDoUpdate({
							target: [
								conversationParticipantActivity.organizationId,
								conversationParticipantActivity.conversationId,
								conversationParticipantActivity.participantId
							],
							set: { lastVotedAt: votedAt, expiresAt }
						})
				]);
				await finalizeConversationAnalysisRequest(
					database,
					analysisRequest,
					{
						organizationId: conversation.organizationId,
						conversationId: conversation.id
					},
					getRequestEvent().platform?.env
				);
			} else if (flowValidation?.metadata) {
				await database.batch([
					receipt,
					database.insert(metadataAnswers).values({
						id: crypto.randomUUID(),
						organizationId: conversation.organizationId,
						conversationId: conversation.id,
						participantId,
						flowCardId: current.card.cardInstanceId,
						submissionId: submission.submissionId,
						kind: flowValidation.metadata.kind,
						answer: flowValidation.metadata.answer
					})
				]);
			} else {
				await receipt;
			}
		} catch (cause) {
			if (await hasAcceptedReceipt()) {
				return {
					state: await this.getState(conversation, participantId, options),
					disposition: 'replayed'
				};
			}

			const recoveredState = await this.getState(conversation, participantId, options);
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

		if (current.card.kind === 'statement') {
			const rapidVoteCheck = traced('conversation.detectRapidVoting', 'db', () =>
				this.detectRapidVoting(conversation, participantId)
			);
			try {
				const executionContext = getRequestEvent().platform?.ctx;
				if (executionContext) executionContext.waitUntil(rapidVoteCheck);
				else await rapidVoteCheck;
			} catch {
				await rapidVoteCheck;
			}
		}

		return {
			state: await traced('conversation.getState.next', 'db', () =>
				this.getState(conversation, participantId, options)
			),
			disposition: 'accepted'
		};
	}
});

export type ParticipantConversationRepository = ReturnType<
	typeof createParticipantConversationRepository
>;
