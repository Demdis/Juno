import {
	normalizeConversationSurfaceContent,
	type LocalizedConversationSurfaceContent
} from '$lib/conversation-surface-content';
import {
	resolveOrganizationFlowCardUpdate,
	type OrganizationFlowCardKind
} from '$lib/conversation-flow/card-update-policy';
import { statementBodySchema } from '../../statement-content';
import type { VotingButtonConfiguration } from '$lib/conversation-voting/voting-buttons';
import { canonicalizeLanguage, getLanguageDisplayName } from '$lib/language-preference';
import {
	assessAndStoreStatementModeration,
	createStatementModerationService,
	scheduleStatementModeration,
	type StatementModerationService,
	type StoredStatementModerationAssessment
} from '$lib/server/statement-moderation';
import { statementModerationSeverity } from '$lib/statement-moderation';
import { translateMissingStatementLanguages } from '$lib/server/statement-translations';
import {
	createTextTranslationService,
	type TextTranslationService
} from '$lib/server/text-translation';
import type { ControlDb } from '$lib/server/db/control/client';
import { member, organization, user } from '$lib/server/db/control/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import type {
	OrganizationEventRetentionClass,
	OrganizationEventType,
	OrganizationEventVisibility
} from '$lib/server/db/organization/events.schema';
import {
	clusterResultParticipants,
	conversationAccessGrants,
	conversationAnalysisPublications,
	conversationCardSubmissions,
	conversationFlowCards,
	conversationParticipantAttributions,
	metadataAnswers,
	conversationSurfaceContent,
	conversations,
	organizationEvents,
	organizationSources,
	participants,
	statements,
	statementModerationAssessments,
	statementTranslations,
	voteInvalidations,
	votes
} from '$lib/server/db/organization/schema';
import type {
	OrganizationAssignableRole,
	OrganizationPermissionRequest
} from '$lib/server/auth-permissions';
import type {
	ConversationAccessLevel,
	OrganizationAuthorization
} from '$lib/server/organization-authorization';
import {
	appendOrganizationEvent,
	createOrganizationEventInsert,
	createOrganizationEventRecord
} from '$lib/server/organization-events';
import { and, asc, count, desc, eq, inArray, isNull, lte, max, sql } from 'drizzle-orm';
import { union } from 'drizzle-orm/pg-core';
import { summarizeFlowCardAnswers } from '$lib/conversation-flow/answer-summary';
import {
	CARD_ANSWER_FILTER_KINDS,
	cardAnswerFilterOptions
} from '$lib/conversation-flow/card-answer-filter';
import { flowCardTitle } from '$lib/conversation-flow/format-answer';

export type ConversationLifecycleStatus = 'draft' | 'open' | 'closed' | 'archived';
export type ConversationLifecycleTarget = Exclude<ConversationLifecycleStatus, 'archived'>;

const conversationLifecycleTargets: Record<
	ConversationLifecycleStatus,
	readonly ConversationLifecycleTarget[]
> = {
	draft: ['open', 'closed'],
	open: ['draft', 'closed'],
	closed: ['open'],
	archived: []
};

export const isConversationLifecycleStatus = (
	value: string
): value is ConversationLifecycleStatus => Object.hasOwn(conversationLifecycleTargets, value);

export const canTransitionConversationStatus = (
	statusBefore: ConversationLifecycleStatus,
	statusAfter: ConversationLifecycleTarget
) => conversationLifecycleTargets[statusBefore].includes(statusAfter);

const loadStatementModerationAssessments = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	statementIds: string[]
): Promise<Map<string, StoredStatementModerationAssessment>> => {
	if (statementIds.length === 0) return new Map();
	const rows = await database
		.select({
			statementId: statementModerationAssessments.statementId,
			status: statementModerationAssessments.status,
			verdict: statementModerationAssessments.verdict,
			reasons: statementModerationAssessments.reasons,
			confidence: statementModerationAssessments.confidence,
			model: statementModerationAssessments.model,
			error: statementModerationAssessments.error,
			assessedAt: statementModerationAssessments.assessedAt
		})
		.from(statementModerationAssessments)
		.where(
			and(
				eq(statementModerationAssessments.organizationId, organizationId),
				eq(statementModerationAssessments.conversationId, conversationId),
				inArray(statementModerationAssessments.statementId, statementIds)
			)
		);
	return new Map(
		rows.map((row) => [
			row.statementId,
			{
				status: row.status,
				verdict: row.verdict,
				reasons: row.reasons,
				confidence: row.confidence,
				model: row.model,
				error: row.error,
				assessedAt: row.assessedAt
			}
		])
	);
};

/** Queue order: flagged first, then needs-review, then ok/unassessed, oldest first within each band. */
const compareModerationQueue = <
	T extends { id: string; createdAt: Date; moderation: StoredStatementModerationAssessment | null }
>(
	left: T,
	right: T
): number => {
	const severityOf = (moderation: StoredStatementModerationAssessment | null) =>
		moderation?.status === 'complete' && moderation.verdict
			? statementModerationSeverity[moderation.verdict]
			: 3;
	return (
		severityOf(left.moderation) - severityOf(right.moderation) ||
		left.createdAt.getTime() - right.createdAt.getTime() ||
		(left.id < right.id ? -1 : left.id > right.id ? 1 : 0)
	);
};

export const createOrganizationsRepository = (
	controlDatabase: ControlDb,
	organizationDatabase: OrganizationDb,
	authorization: OrganizationAuthorization,
	moderationService: StatementModerationService = createStatementModerationService(),
	translationService: TextTranslationService = createTextTranslationService()
) => ({
	async requirePermission(organizationId: string, permissions: OrganizationPermissionRequest) {
		await authorization.require(organizationId, permissions);
	},

	async requireConversationPermission(
		organizationId: string,
		conversationId: string,
		permissions: OrganizationPermissionRequest
	) {
		await authorization.requireConversationPermission(organizationId, conversationId, permissions);
	},

	async findOrganizationBySlug(slug: string) {
		const [resolved] = await controlDatabase
			.select({
				id: organization.id,
				name: organization.name,
				slug: organization.slug,
				logo: organization.logo
			})
			.from(organization)
			.where(eq(organization.slug, slug))
			.limit(1);

		return resolved;
	},

	async updateOrganizationProfile(input: {
		organizationId: string;
		name: string;
		logo: string | null;
	}) {
		await authorization.require(input.organizationId, { organization: ['update'] });
		await authorization.updateOrganization(input.organizationId, {
			name: input.name,
			logo: input.logo
		});
	},

	async findMembership(organizationId: string, userId: string) {
		await authorization.require(organizationId, { conversation: ['participate'] });
		const [resolved] = await controlDatabase
			.select({ id: member.id, role: member.role })
			.from(member)
			.where(and(eq(member.organizationId, organizationId), eq(member.userId, userId)))
			.limit(1);

		return resolved;
	},

	async listMembers(organizationId: string) {
		await authorization.require(organizationId, { memberDirectory: ['read'] });
		return controlDatabase
			.select({
				id: member.id,
				userId: member.userId,
				role: member.role,
				createdAt: member.createdAt,
				name: user.name,
				email: user.email,
				image: user.image,
				avatarSeed: user.avatarSeed
			})
			.from(member)
			.innerJoin(user, eq(user.id, member.userId))
			.where(eq(member.organizationId, organizationId))
			.orderBy(
				sql`case ${member.role} when 'owner' then 0 when 'admin' then 1 when 'moderator' then 2 when 'viewer' then 3 else 4 end`,
				asc(user.name),
				asc(member.id)
			);
	},

	async updateMemberRole(input: {
		organizationId: string;
		memberId: string;
		role: OrganizationAssignableRole;
	}) {
		await authorization.require(input.organizationId, { memberDirectory: ['manage'] });
		const [current] = await controlDatabase
			.select({ id: member.id, userId: member.userId, role: member.role })
			.from(member)
			.where(and(eq(member.organizationId, input.organizationId), eq(member.id, input.memberId)))
			.limit(1);
		if (!current) return { status: 'not-found' as const };
		if (current.role === 'owner') return { status: 'owner' as const };
		if (current.userId === authorization.user.id) return { status: 'self' as const };
		if (current.role === input.role) return { status: 'unchanged' as const };

		await authorization.updateMemberRole(input.organizationId, input.memberId, input.role);
		await appendOrganizationEvent(organizationDatabase, {
			organizationId: input.organizationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'member.role.updated',
			subjectType: 'member',
			subjectId: input.memberId,
			data: { member: { roleBefore: current.role, roleAfter: input.role } }
		});
		return { status: 'updated' as const };
	},

	async listConversationAccessGrants(organizationId: string, conversationId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			conversationAccess: ['manage']
		});
		const grants = await organizationDatabase
			.select({
				id: conversationAccessGrants.id,
				memberId: conversationAccessGrants.memberId,
				accessLevel: conversationAccessGrants.accessLevel,
				grantedAt: conversationAccessGrants.grantedAt
			})
			.from(conversationAccessGrants)
			.where(
				and(
					eq(conversationAccessGrants.organizationId, organizationId),
					eq(conversationAccessGrants.conversationId, conversationId),
					isNull(conversationAccessGrants.revokedAt)
				)
			)
			.orderBy(asc(conversationAccessGrants.grantedAt), asc(conversationAccessGrants.id));
		if (grants.length === 0) return [];

		const memberRows = await controlDatabase
			.select({
				id: member.id,
				role: member.role,
				name: user.name,
				email: user.email,
				image: user.image,
				userId: member.userId,
				avatarSeed: user.avatarSeed
			})
			.from(member)
			.innerJoin(user, eq(user.id, member.userId))
			.where(
				and(
					eq(member.organizationId, organizationId),
					inArray(
						member.id,
						grants.map((grant) => grant.memberId)
					)
				)
			);
		const membersById = new Map(memberRows.map((resolved) => [resolved.id, resolved]));
		return grants.map((grant) => ({ ...grant, member: membersById.get(grant.memberId) ?? null }));
	},

	async searchConversationAccessCandidates(input: {
		organizationId: string;
		conversationId: string;
		search: string;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			conversationAccess: ['manage']
		});
		const normalizedSearch = input.search.trim().toLocaleLowerCase();
		const candidates = await controlDatabase
			.select({
				id: member.id,
				userId: member.userId,
				name: user.name,
				email: user.email,
				image: user.image,
				avatarSeed: user.avatarSeed
			})
			.from(member)
			.innerJoin(user, eq(user.id, member.userId))
			.where(and(eq(member.organizationId, input.organizationId), eq(member.role, 'participant')))
			.orderBy(asc(user.name), asc(member.id));
		return candidates
			.filter(
				(candidate) =>
					candidate.name.toLocaleLowerCase().includes(normalizedSearch) ||
					candidate.email.toLocaleLowerCase().includes(normalizedSearch)
			)
			.slice(0, 20);
	},

	async setConversationAccess(input: {
		organizationId: string;
		conversationId: string;
		memberId: string;
		accessLevel: ConversationAccessLevel;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			conversationAccess: ['manage']
		});
		const [[targetMember], [existingGrant]] = await Promise.all([
			controlDatabase
				.select({ id: member.id, role: member.role })
				.from(member)
				.where(and(eq(member.organizationId, input.organizationId), eq(member.id, input.memberId)))
				.limit(1),
			organizationDatabase
				.select({
					id: conversationAccessGrants.id,
					accessLevel: conversationAccessGrants.accessLevel,
					revokedAt: conversationAccessGrants.revokedAt
				})
				.from(conversationAccessGrants)
				.where(
					and(
						eq(conversationAccessGrants.organizationId, input.organizationId),
						eq(conversationAccessGrants.conversationId, input.conversationId),
						eq(conversationAccessGrants.memberId, input.memberId)
					)
				)
				.limit(1)
		]);
		if (!targetMember) return { status: 'member-not-found' as const };
		if (targetMember.role !== 'participant') return { status: 'member-ineligible' as const };
		if (
			existingGrant &&
			!existingGrant.revokedAt &&
			existingGrant.accessLevel === input.accessLevel
		) {
			return { status: 'unchanged' as const };
		}

		const id = existingGrant?.id ?? crypto.randomUUID();
		const grantedAt = new Date();
		const grantWrite = existingGrant
			? organizationDatabase
					.update(conversationAccessGrants)
					.set({
						accessLevel: input.accessLevel,
						grantedByUserId: authorization.user.id,
						grantedAt,
						revokedByUserId: null,
						revokedAt: null
					})
					.where(eq(conversationAccessGrants.id, id))
			: organizationDatabase.insert(conversationAccessGrants).values({
					id,
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					memberId: input.memberId,
					accessLevel: input.accessLevel,
					grantedByUserId: authorization.user.id,
					grantedAt
				});
		const eventInput = {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user' as const,
			actorId: authorization.user.id,
			subjectType: 'conversation' as const,
			subjectId: input.conversationId,
			data: { conversationAccess: { memberId: input.memberId, accessLevel: input.accessLevel } },
			occurredAt: grantedAt
		};
		const eventInsert =
			existingGrant && !existingGrant.revokedAt
				? createOrganizationEventInsert(organizationDatabase, {
						...eventInput,
						eventType: 'conversation.access.updated'
					})
				: createOrganizationEventInsert(organizationDatabase, {
						...eventInput,
						eventType: 'conversation.access.granted'
					});
		await organizationDatabase.batch([grantWrite, eventInsert]);
		return {
			status:
				existingGrant && !existingGrant.revokedAt ? ('updated' as const) : ('granted' as const),
			id
		};
	},

	async revokeConversationAccess(input: {
		organizationId: string;
		conversationId: string;
		memberId: string;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			conversationAccess: ['manage']
		});
		const [grant] = await organizationDatabase
			.select({
				id: conversationAccessGrants.id,
				accessLevel: conversationAccessGrants.accessLevel
			})
			.from(conversationAccessGrants)
			.where(
				and(
					eq(conversationAccessGrants.organizationId, input.organizationId),
					eq(conversationAccessGrants.conversationId, input.conversationId),
					eq(conversationAccessGrants.memberId, input.memberId),
					isNull(conversationAccessGrants.revokedAt)
				)
			)
			.limit(1);
		if (!grant) return { status: 'not-found' as const };

		const revokedAt = new Date();
		const grantUpdate = organizationDatabase
			.update(conversationAccessGrants)
			.set({ revokedByUserId: authorization.user.id, revokedAt })
			.where(
				and(eq(conversationAccessGrants.id, grant.id), isNull(conversationAccessGrants.revokedAt))
			);
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'conversation.access.revoked',
			subjectType: 'conversation',
			subjectId: input.conversationId,
			data: { conversationAccess: { memberId: input.memberId, accessLevel: grant.accessLevel } },
			occurredAt: revokedAt
		});
		await organizationDatabase.batch([grantUpdate, eventInsert]);
		return { status: 'revoked' as const };
	},

	async getOverview(organizationId: string) {
		// Resolve scope here as well as in the list: layout context is not authorization.
		const canReadAll = await authorization.has(organizationId, { conversation: ['readAll'] });
		const grantedConversationIds = canReadAll
			? null
			: await authorization.listGrantedConversationIds(organizationId);
		if (!canReadAll) {
			await authorization.require(organizationId, { conversation: ['participate'] });
		}
		const canReadMembers = await authorization.has(organizationId, { memberDirectory: ['read'] });
		const conversationScope = and(
			eq(conversations.organizationId, organizationId),
			grantedConversationIds ? inArray(conversations.id, grantedConversationIds) : undefined
		);
		const [[membershipSummary], [conversationSummary], currentConversations] = await Promise.all([
			canReadMembers
				? controlDatabase
						.select({ total: count() })
						.from(member)
						.where(eq(member.organizationId, organizationId))
				: Promise.resolve([]),
			organizationDatabase
				.select({
					total: count(),
					draft: sql<number>`sum(case when ${conversations.status} = 'draft' then 1 else 0 end)`,
					open: sql<number>`sum(case when ${conversations.status} = 'open' then 1 else 0 end)`,
					closed: sql<number>`sum(case when ${conversations.status} = 'closed' then 1 else 0 end)`
				})
				.from(conversations)
				.where(conversationScope),
			organizationDatabase
				.select({
					id: conversations.id,
					slug: conversations.slug,
					title: conversations.title,
					status: conversations.status,
					updatedAt: conversations.updatedAt
				})
				.from(conversations)
				.where(and(conversationScope, inArray(conversations.status, ['draft', 'open'])))
				.orderBy(desc(conversations.updatedAt))
				.limit(8)
		]);

		return {
			scope: canReadAll ? ('organization' as const) : ('assigned' as const),
			members: canReadMembers ? (membershipSummary?.total ?? 0) : null,
			conversations: conversationSummary?.total ?? 0,
			draftConversations: Number(conversationSummary?.draft ?? 0),
			openConversations: Number(conversationSummary?.open ?? 0),
			closedConversations: Number(conversationSummary?.closed ?? 0),
			currentConversations
		};
	},

	async createConversation(input: {
		organizationId: string;
		id?: string;
		slug: string;
		title: string;
		description: string | null;
		coverImage?: string | null;
		defaultLanguage: string;
		additionalLanguages: string[];
	}) {
		await authorization.require(input.organizationId, { conversation: ['create'] });
		const { id: requestedId, ...values } = input;
		const id = requestedId ?? crypto.randomUUID();
		const occurredAt = new Date();
		const conversationInsert = organizationDatabase
			.insert(conversations)
			.values({ id, ...values, createdAt: occurredAt, updatedAt: occurredAt });
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: id,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'conversation.created',
			subjectType: 'conversation',
			subjectId: id,
			data: {
				conversation: {
					title: input.title,
					description: input.description,
					coverImage: input.coverImage ?? null,
					votingContent: {},
					defaultLanguage: input.defaultLanguage,
					additionalLanguages: input.additionalLanguages,
					status: 'draft'
				}
			},
			occurredAt
		});
		await organizationDatabase.batch([conversationInsert, eventInsert]);
		return { id, slug: input.slug };
	},

	async listConversations(organizationId: string) {
		const canReadAll = await authorization.has(organizationId, { conversation: ['readAll'] });
		const grantedConversationIds = canReadAll
			? null
			: await authorization.listGrantedConversationIds(organizationId);
		if (!canReadAll) {
			await authorization.require(organizationId, { conversation: ['participate'] });
			if (grantedConversationIds?.length === 0) return [];
		}
		const conversationScope = grantedConversationIds
			? and(
					eq(conversations.organizationId, organizationId),
					inArray(conversations.id, grantedConversationIds)
				)
			: eq(conversations.organizationId, organizationId);
		const [conversationRows, statementRows, voteRows] = await Promise.all([
			organizationDatabase
				.select({
					id: conversations.id,
					slug: conversations.slug,
					title: conversations.title,
					description: conversations.description,
					status: conversations.status,
					accessMode: conversations.accessMode,
					defaultLanguage: conversations.defaultLanguage,
					additionalLanguages: conversations.additionalLanguages,
					updatedAt: conversations.updatedAt
				})
				.from(conversations)
				.where(conversationScope)
				.orderBy(desc(conversations.updatedAt)),
			organizationDatabase
				.select({
					conversationId: statements.conversationId,
					total: count(),
					pending: sql<number>`sum(case when ${statements.status} = 'draft' then 1 else 0 end)`
				})
				.from(statements)
				.where(
					grantedConversationIds
						? and(
								eq(statements.organizationId, organizationId),
								inArray(statements.conversationId, grantedConversationIds)
							)
						: eq(statements.organizationId, organizationId)
				)
				.groupBy(statements.conversationId),
			organizationDatabase
				.select({ conversationId: votes.conversationId, total: count() })
				.from(votes)
				.leftJoin(voteInvalidations, eq(voteInvalidations.voteId, votes.id))
				.where(
					and(
						eq(votes.organizationId, organizationId),
						grantedConversationIds
							? inArray(votes.conversationId, grantedConversationIds)
							: undefined,
						isNull(voteInvalidations.voteId)
					)
				)
				.groupBy(votes.conversationId)
		]);
		const statementCounts = new Map(statementRows.map((row) => [row.conversationId, row]));
		const voteCounts = new Map(voteRows.map((row) => [row.conversationId, row.total]));

		return conversationRows.map((conversation) => ({
			...conversation,
			statementCount: statementCounts.get(conversation.id)?.total ?? 0,
			pendingStatementCount: Number(statementCounts.get(conversation.id)?.pending ?? 0),
			voteCount: voteCounts.get(conversation.id) ?? 0
		}));
	},

	async findConversationBySlug(organizationId: string, slug: string) {
		const [conversation] = await organizationDatabase
			.select({
				id: conversations.id,
				slug: conversations.slug,
				title: conversations.title,
				description: conversations.description,
				coverImage: conversations.coverImage,
				status: conversations.status,
				accessMode: conversations.accessMode,
				authenticationRequired: conversations.authenticationRequired,
				participantStatementsEnabled: conversations.participantStatementsEnabled,
				pendingStatementsVisible: conversations.pendingStatementsVisible,
				butterflyEnabled: conversations.butterflyEnabled,
				votingButtons: conversations.votingButtons,
				defaultLanguage: conversations.defaultLanguage,
				additionalLanguages: conversations.additionalLanguages,
				initialVoteTarget: conversations.initialVoteTarget,
				createdAt: conversations.createdAt,
				updatedAt: conversations.updatedAt
			})
			.from(conversations)
			.where(and(eq(conversations.organizationId, organizationId), eq(conversations.slug, slug)))
			.limit(1);
		if (!conversation) return undefined;
		await authorization.requireConversationPermission(organizationId, conversation.id, {
			conversation: ['readAll']
		});

		const [[statementSummary], [voteSummary], [participantSummary], surfaceContentRows] =
			await Promise.all([
				organizationDatabase
					.select({
						total: count(),
						pending: sql<number>`sum(case when ${statements.status} = 'draft' then 1 else 0 end)`,
						rejected: sql<number>`sum(case when ${statements.status} = 'rejected' then 1 else 0 end)`
					})
					.from(statements)
					.where(
						and(
							eq(statements.organizationId, organizationId),
							eq(statements.conversationId, conversation.id)
						)
					),
				organizationDatabase
					.select({ total: count() })
					.from(votes)
					.leftJoin(voteInvalidations, eq(voteInvalidations.voteId, votes.id))
					.where(
						and(
							eq(votes.organizationId, organizationId),
							eq(votes.conversationId, conversation.id),
							isNull(voteInvalidations.voteId)
						)
					),
				organizationDatabase
					.select({
						total: sql<number>`count(distinct ${votes.participantId})`
					})
					.from(votes)
					.leftJoin(voteInvalidations, eq(voteInvalidations.voteId, votes.id))
					.where(
						and(
							eq(votes.organizationId, organizationId),
							eq(votes.conversationId, conversation.id),
							isNull(voteInvalidations.voteId)
						)
					),
				organizationDatabase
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
							eq(conversationSurfaceContent.conversationId, conversation.id)
						)
					)
			]);

		return {
			...conversation,
			votingContent: Object.fromEntries(
				surfaceContentRows
					.filter(({ surface }) => surface === 'voting')
					.map(({ language, headerMarkdown, footerMarkdown }) => [
						language,
						{ headerMarkdown, footerMarkdown }
					])
			),
			reportContent: Object.fromEntries(
				surfaceContentRows
					.filter(({ surface }) => surface === 'report')
					.map(({ language, headerMarkdown, footerMarkdown }) => [
						language,
						{ headerMarkdown, footerMarkdown }
					])
			),
			statementCount: statementSummary?.total ?? 0,
			pendingStatementCount: Number(statementSummary?.pending ?? 0),
			rejectedStatementCount: Number(statementSummary?.rejected ?? 0),
			voteCount: voteSummary?.total ?? 0,
			participantCount: Number(participantSummary?.total ?? 0)
		};
	},

	async listConversationActivity(organizationId: string, conversationId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			analysis: ['read']
		});
		// Clustering membership comes from the active published analysis result. A participant
		// without a row in that result is "unclustered"; the flag is applied to the whole history.
		const activePublication = and(
			eq(conversationAnalysisPublications.organizationId, votes.organizationId),
			eq(conversationAnalysisPublications.conversationId, votes.conversationId)
		);
		const activeClusterMembership = and(
			eq(clusterResultParticipants.organizationId, votes.organizationId),
			eq(clusterResultParticipants.conversationId, votes.conversationId),
			eq(clusterResultParticipants.resultId, conversationAnalysisPublications.activeResultId),
			eq(clusterResultParticipants.participantId, votes.participantId)
		);
		const validConversationVotes = and(
			eq(votes.organizationId, organizationId),
			eq(votes.conversationId, conversationId),
			isNull(voteInvalidations.voteId)
		);
		const [statementRows, voteRows, participantRows, publicationRows] = await Promise.all([
			organizationDatabase
				.select({ createdAt: statements.createdAt })
				.from(statements)
				.where(
					and(
						eq(statements.organizationId, organizationId),
						eq(statements.conversationId, conversationId)
					)
				)
				.orderBy(asc(statements.createdAt), asc(statements.id)),
			organizationDatabase
				.select({
					castAt: votes.castAt,
					clustered: sql<boolean>`${clusterResultParticipants.participantId} is not null`
				})
				.from(votes)
				.leftJoin(voteInvalidations, eq(voteInvalidations.voteId, votes.id))
				.leftJoin(conversationAnalysisPublications, activePublication)
				.leftJoin(clusterResultParticipants, activeClusterMembership)
				.where(validConversationVotes)
				.orderBy(asc(votes.castAt), asc(votes.id)),
			organizationDatabase
				.select({
					firstSubmittedAt: sql<number>`min(${votes.castAt})`,
					clustered: sql<boolean>`bool_or(${clusterResultParticipants.participantId} is not null)`
				})
				.from(votes)
				.leftJoin(voteInvalidations, eq(voteInvalidations.voteId, votes.id))
				.leftJoin(conversationAnalysisPublications, activePublication)
				.leftJoin(clusterResultParticipants, activeClusterMembership)
				.where(validConversationVotes)
				.groupBy(votes.participantId)
				.orderBy(sql`min(${votes.castAt})`),
			organizationDatabase
				.select({ activeResultId: conversationAnalysisPublications.activeResultId })
				.from(conversationAnalysisPublications)
				.where(
					and(
						eq(conversationAnalysisPublications.organizationId, organizationId),
						eq(conversationAnalysisPublications.conversationId, conversationId)
					)
				)
				.limit(1)
		]);

		return {
			clusteringPublished: publicationRows.length > 0,
			statementCreatedAt: statementRows.map((statement) => statement.createdAt),
			votes: voteRows.map((vote) => ({ castAt: vote.castAt, clustered: Boolean(vote.clustered) })),
			participants: participantRows.map((participant) => ({
				firstSubmittedAt: new Date(Number(participant.firstSubmittedAt)),
				clustered: Boolean(participant.clustered)
			}))
		};
	},

	async listConversationSourceSummary(organizationId: string, conversationId: string) {
		await Promise.all([
			authorization.require(organizationId, { source: ['read'] }),
			authorization.requireConversationPermission(organizationId, conversationId, {
				analysis: ['read']
			})
		]);
		return organizationDatabase
			.select({
				sourceId: organizationSources.id,
				name: organizationSources.name,
				slug: organizationSources.slug,
				status: organizationSources.status,
				arrivedParticipants: sql<number>`count(distinct coalesce(${participants.mergedIntoId}, ${participants.id}))::int`,
				newParticipants: sql<number>`count(distinct coalesce(${participants.mergedIntoId}, ${participants.id})) filter (where ${conversationParticipantAttributions.participantCreated})::int`,
				votingParticipants: sql<number>`count(distinct coalesce(${participants.mergedIntoId}, ${participants.id})) filter (where ${votes.id} is not null and ${voteInvalidations.voteId} is null)::int`,
				validVotes: sql<number>`count(distinct ${votes.id}) filter (where ${voteInvalidations.voteId} is null)::int`,
				submittedStatements: sql<number>`count(distinct ${statements.id})::int`
			})
			.from(conversationParticipantAttributions)
			.innerJoin(
				organizationSources,
				and(
					eq(
						organizationSources.organizationId,
						conversationParticipantAttributions.organizationId
					),
					eq(organizationSources.id, conversationParticipantAttributions.sourceId)
				)
			)
			.innerJoin(
				participants,
				and(
					eq(participants.organizationId, conversationParticipantAttributions.organizationId),
					eq(participants.id, conversationParticipantAttributions.participantId)
				)
			)
			.leftJoin(
				votes,
				and(
					eq(votes.organizationId, conversationParticipantAttributions.organizationId),
					eq(votes.conversationId, conversationParticipantAttributions.conversationId),
					eq(votes.participantId, conversationParticipantAttributions.participantId)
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
			.leftJoin(
				statements,
				and(
					eq(statements.organizationId, conversationParticipantAttributions.organizationId),
					eq(statements.conversationId, conversationParticipantAttributions.conversationId),
					eq(statements.sourceId, conversationParticipantAttributions.sourceId)
				)
			)
			.where(
				and(
					eq(conversationParticipantAttributions.organizationId, organizationId),
					eq(conversationParticipantAttributions.conversationId, conversationId)
				)
			)
			.groupBy(
				organizationSources.id,
				organizationSources.name,
				organizationSources.slug,
				organizationSources.status
			)
			.having(
				sql`count(distinct ${votes.id}) filter (where ${voteInvalidations.voteId} is null) > 0`
			)
			.orderBy(
				desc(sql`count(distinct ${votes.id}) filter (where ${voteInvalidations.voteId} is null)`),
				asc(organizationSources.name),
				asc(organizationSources.id)
			);
	},

	async listConversationSourceClusterSummary(organizationId: string, conversationId: string) {
		await Promise.all([
			authorization.require(organizationId, { source: ['read'] }),
			authorization.requireConversationPermission(organizationId, conversationId, {
				analysis: ['read']
			})
		]);
		return organizationDatabase
			.select({
				sourceId: organizationSources.id,
				clusterId: clusterResultParticipants.clusterId,
				participantCount: sql<number>`count(distinct ${clusterResultParticipants.participantId})::int`
			})
			.from(conversationParticipantAttributions)
			.innerJoin(
				organizationSources,
				and(
					eq(
						organizationSources.organizationId,
						conversationParticipantAttributions.organizationId
					),
					eq(organizationSources.id, conversationParticipantAttributions.sourceId)
				)
			)
			.innerJoin(
				conversationAnalysisPublications,
				and(
					eq(
						conversationAnalysisPublications.organizationId,
						conversationParticipantAttributions.organizationId
					),
					eq(
						conversationAnalysisPublications.conversationId,
						conversationParticipantAttributions.conversationId
					)
				)
			)
			.innerJoin(
				clusterResultParticipants,
				and(
					eq(
						clusterResultParticipants.organizationId,
						conversationParticipantAttributions.organizationId
					),
					eq(
						clusterResultParticipants.conversationId,
						conversationParticipantAttributions.conversationId
					),
					eq(clusterResultParticipants.resultId, conversationAnalysisPublications.activeResultId),
					eq(
						clusterResultParticipants.participantId,
						conversationParticipantAttributions.participantId
					)
				)
			)
			.where(
				and(
					eq(conversationParticipantAttributions.organizationId, organizationId),
					eq(conversationParticipantAttributions.conversationId, conversationId)
				)
			)
			.groupBy(organizationSources.id, clusterResultParticipants.clusterId)
			.orderBy(asc(organizationSources.id), asc(clusterResultParticipants.clusterId));
	},

	async listConversationFlowCards(organizationId: string, conversationId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			flow: ['read']
		});
		return organizationDatabase
			.select({
				id: conversationFlowCards.id,
				number: conversationFlowCards.number,
				kind: conversationFlowCards.kind,
				status: conversationFlowCards.status,
				position: conversationFlowCards.position,
				config: conversationFlowCards.config,
				createdAt: conversationFlowCards.createdAt,
				updatedAt: conversationFlowCards.updatedAt
			})
			.from(conversationFlowCards)
			.where(
				and(
					eq(conversationFlowCards.organizationId, organizationId),
					eq(conversationFlowCards.conversationId, conversationId),
					eq(conversationFlowCards.status, 'active')
				)
			)
			.orderBy(
				sql`case when ${conversationFlowCards.position} is null then 1 else 0 end`,
				asc(conversationFlowCards.position),
				asc(conversationFlowCards.createdAt),
				asc(conversationFlowCards.id)
			);
	},

	/**
	 * Cards a custom report or exploratory analysis can filter participants by, with the values the
	 * server accepts for each. Archived cards stay available because their answers remain valid
	 * historical evidence; drafts are omitted because nobody can have answered them.
	 */
	async listReportFilterFlowCards(organizationId: string, conversationId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			report: ['edit']
		});
		const cards = await organizationDatabase
			.select({
				id: conversationFlowCards.id,
				number: conversationFlowCards.number,
				kind: conversationFlowCards.kind,
				status: conversationFlowCards.status,
				config: conversationFlowCards.config
			})
			.from(conversationFlowCards)
			.where(
				and(
					eq(conversationFlowCards.organizationId, organizationId),
					eq(conversationFlowCards.conversationId, conversationId),
					inArray(conversationFlowCards.kind, [...CARD_ANSWER_FILTER_KINDS]),
					inArray(conversationFlowCards.status, ['active', 'archived'])
				)
			)
			.orderBy(
				sql`case when ${conversationFlowCards.status} = 'active' then 0 else 1 end`,
				sql`case when ${conversationFlowCards.position} is null then 1 else 0 end`,
				asc(conversationFlowCards.position),
				asc(conversationFlowCards.createdAt),
				asc(conversationFlowCards.id)
			);
		return cards.flatMap((card) => {
			const options = cardAnswerFilterOptions(card);
			return options
				? [
						{
							id: card.id,
							number: card.number,
							status: card.status,
							title: flowCardTitle(card.config, ''),
							...options
						}
					]
				: [];
		});
	},

	/**
	 * Aggregated special-card answers for the administration Answers pages. Counts, option
	 * distributions, rating statistics, and a few recent free-text samples are computed in Postgres
	 * so the overview never ships individual answers or participant identities to the browser.
	 */
	async listConversationFlowCardAnswerSummaries(
		organizationId: string,
		conversationId: string,
		options: { flowCardId?: string } = {}
	) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			participantData: ['read']
		});
		const { flowCardId } = options;
		const cardScope = and(
			eq(conversationFlowCards.organizationId, organizationId),
			eq(conversationFlowCards.conversationId, conversationId),
			flowCardId ? eq(conversationFlowCards.id, flowCardId) : undefined
		);
		const submissionScope = and(
			eq(conversationCardSubmissions.organizationId, organizationId),
			eq(conversationCardSubmissions.conversationId, conversationId),
			eq(conversationCardSubmissions.subjectType, 'flow-card'),
			flowCardId ? eq(conversationCardSubmissions.subjectId, flowCardId) : undefined
		);
		const answerScope = and(
			eq(metadataAnswers.organizationId, organizationId),
			eq(metadataAnswers.conversationId, conversationId),
			flowCardId ? eq(metadataAnswers.flowCardId, flowCardId) : undefined
		);
		const answered = sql`(
			nullif(btrim(${metadataAnswers.answer} ->> 'value'), '') is not null
			or (jsonb_typeof(${metadataAnswers.answer} -> 'values') = 'array'
				and jsonb_array_length(${metadataAnswers.answer} -> 'values') > 0)
			or nullif(btrim(${metadataAnswers.answer} ->> 'otherText'), '') is not null
		)`;
		const ratingValue = sql`case when ${metadataAnswers.kind} = 'rating'
			and jsonb_typeof(${metadataAnswers.answer} -> 'value') = 'number'
			then (${metadataAnswers.answer} ->> 'value')::numeric end`;
		const sampleText = sql<string>`coalesce(
			nullif(btrim(${metadataAnswers.answer} ->> 'otherText'), ''),
			case when ${metadataAnswers.kind} in ('short-text', 'long-text')
				then nullif(btrim(${metadataAnswers.answer} ->> 'value'), '') end
		)`;
		const reachedParticipants = union(
			organizationDatabase
				.select({ participantId: votes.participantId })
				.from(votes)
				.leftJoin(voteInvalidations, eq(voteInvalidations.voteId, votes.id))
				.where(
					and(
						eq(votes.organizationId, organizationId),
						eq(votes.conversationId, conversationId),
						isNull(voteInvalidations.voteId)
					)
				),
			organizationDatabase
				.select({ participantId: conversationCardSubmissions.participantId })
				.from(conversationCardSubmissions)
				.where(
					and(
						eq(conversationCardSubmissions.organizationId, organizationId),
						eq(conversationCardSubmissions.conversationId, conversationId)
					)
				)
		).as('reached_participant');
		const rankedSamples = organizationDatabase
			.select({
				id: metadataAnswers.id,
				flowCardId: metadataAnswers.flowCardId,
				text: sampleText.as('sample_text'),
				answeredAt: metadataAnswers.answeredAt,
				rank: sql<number>`row_number() over (
					partition by ${metadataAnswers.flowCardId}
					order by ${metadataAnswers.answeredAt} desc, ${metadataAnswers.id} asc
				)`.as('sample_rank')
			})
			.from(metadataAnswers)
			.where(and(answerScope, sql`${sampleText} is not null`))
			.as('ranked_sample');

		const [cards, [reached], submissionRows, answerRows, bucketRows, sampleRows] =
			await Promise.all([
				organizationDatabase
					.select({
						id: conversationFlowCards.id,
						number: conversationFlowCards.number,
						kind: conversationFlowCards.kind,
						status: conversationFlowCards.status,
						position: conversationFlowCards.position,
						config: conversationFlowCards.config
					})
					.from(conversationFlowCards)
					.where(cardScope)
					.orderBy(
						sql`case when ${conversationFlowCards.status} = 'active' then 0 else 1 end`,
						sql`case when ${conversationFlowCards.position} is null then 1 else 0 end`,
						asc(conversationFlowCards.position),
						asc(conversationFlowCards.createdAt),
						asc(conversationFlowCards.id)
					),
				organizationDatabase.select({ total: count() }).from(reachedParticipants),
				organizationDatabase
					.select({
						flowCardId: conversationCardSubmissions.subjectId,
						total: count(),
						lastSubmittedAt: max(conversationCardSubmissions.submittedAt)
					})
					.from(conversationCardSubmissions)
					.where(submissionScope)
					.groupBy(conversationCardSubmissions.subjectId),
				organizationDatabase
					.select({
						flowCardId: metadataAnswers.flowCardId,
						answered: sql<number>`count(*) filter (where ${answered})`.mapWith(Number),
						ratingMean: sql<number | null>`avg(${ratingValue})::float8`,
						ratingMedian: sql<
							number | null
						>`percentile_cont(0.5) within group (order by ${ratingValue})`
					})
					.from(metadataAnswers)
					.where(answerScope)
					.groupBy(metadataAnswers.flowCardId),
				organizationDatabase
					.select({
						flowCardId: metadataAnswers.flowCardId,
						value: sql<string | null>`answer_bucket.value`,
						other: sql<boolean>`answer_bucket.other`,
						total: sql<number>`count(*)`.mapWith(Number)
					})
					.from(metadataAnswers)
					.innerJoin(
						sql`lateral (
							select selected.value, false as other
							from jsonb_array_elements_text(
								case when ${metadataAnswers.kind} = 'multiple-select'
									and jsonb_typeof(${metadataAnswers.answer} -> 'values') = 'array'
								then ${metadataAnswers.answer} -> 'values' else '[]'::jsonb end
							) as selected(value)
							union all
							select ${metadataAnswers.answer} ->> 'value', false
							where ${metadataAnswers.kind} in ('agreement', 'single-select', 'rating')
								and jsonb_typeof(${metadataAnswers.answer} -> 'value') in ('string', 'number')
							union all
							select null, true
							where nullif(btrim(${metadataAnswers.answer} ->> 'otherText'), '') is not null
						) as answer_bucket`,
						sql`true`
					)
					.where(answerScope)
					.groupBy(metadataAnswers.flowCardId, sql`answer_bucket.value`, sql`answer_bucket.other`),
				organizationDatabase
					.select({
						id: rankedSamples.id,
						flowCardId: rankedSamples.flowCardId,
						text: rankedSamples.text,
						answeredAt: rankedSamples.answeredAt
					})
					.from(rankedSamples)
					.where(lte(rankedSamples.rank, 3))
					.orderBy(asc(rankedSamples.flowCardId), asc(rankedSamples.rank))
			]);

		const submissionsByCardId = new Map(submissionRows.map((row) => [row.flowCardId, row]));
		const answersByCardId = new Map(answerRows.map((row) => [row.flowCardId, row]));
		const groupByCard = <T extends { flowCardId: string }>(rows: T[]) => {
			const grouped = new Map<string, T[]>();
			for (const row of rows)
				grouped.set(row.flowCardId, [...(grouped.get(row.flowCardId) ?? []), row]);
			return grouped;
		};
		const bucketsByCardId = groupByCard(bucketRows);
		const samplesByCardId = groupByCard(sampleRows);
		const nullableNumber = (value: unknown) =>
			value === null || value === undefined ? null : Number(value);

		return {
			participantCount: Number(reached?.total ?? 0),
			cards: cards.map((card) => {
				const submissions = submissionsByCardId.get(card.id);
				const answers = answersByCardId.get(card.id);
				const responseCount = Number(submissions?.total ?? 0);
				return {
					...card,
					answerCount: responseCount,
					summary: summarizeFlowCardAnswers(card, {
						responseCount,
						answeredCount: answers?.answered ?? 0,
						lastResponseAt: submissions?.lastSubmittedAt ?? null,
						ratingMean: nullableNumber(answers?.ratingMean),
						ratingMedian: nullableNumber(answers?.ratingMedian),
						buckets: (bucketsByCardId.get(card.id) ?? []).map((row) => ({
							value: row.value,
							other: row.other,
							count: row.total
						})),
						samples: (samplesByCardId.get(card.id) ?? []).map((row) => ({
							id: row.id,
							text: row.text,
							answeredAt: row.answeredAt
						}))
					})
				};
			})
		};
	},

	async listConversationFlowCardAnswers(
		organizationId: string,
		conversationId: string,
		flowCardId: string
	) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			participantData: ['read']
		});
		const [card] = await organizationDatabase
			.select({
				id: conversationFlowCards.id,
				number: conversationFlowCards.number,
				kind: conversationFlowCards.kind,
				status: conversationFlowCards.status,
				position: conversationFlowCards.position,
				config: conversationFlowCards.config
			})
			.from(conversationFlowCards)
			.where(
				and(
					eq(conversationFlowCards.organizationId, organizationId),
					eq(conversationFlowCards.conversationId, conversationId),
					eq(conversationFlowCards.id, flowCardId)
				)
			)
			.limit(1);
		if (!card) return { status: 'not-found' as const };

		const informational =
			card.kind === 'text' || card.kind === 'sign-in' || card.kind === 'cluster-result';
		const responseRows = informational
			? (
					await organizationDatabase
						.select({
							id: conversationCardSubmissions.id,
							participantId: conversationCardSubmissions.participantId,
							answeredAt: conversationCardSubmissions.submittedAt
						})
						.from(conversationCardSubmissions)
						.where(
							and(
								eq(conversationCardSubmissions.organizationId, organizationId),
								eq(conversationCardSubmissions.conversationId, conversationId),
								eq(conversationCardSubmissions.subjectType, 'flow-card'),
								eq(conversationCardSubmissions.subjectId, flowCardId)
							)
						)
						.orderBy(
							desc(conversationCardSubmissions.submittedAt),
							asc(conversationCardSubmissions.id)
						)
				).map((row) => ({
					...row,
					kind: card.kind,
					answer: null as Record<string, unknown> | null
				}))
			: await organizationDatabase
					.select({
						id: metadataAnswers.id,
						participantId: metadataAnswers.participantId,
						kind: metadataAnswers.kind,
						answer: metadataAnswers.answer,
						answeredAt: metadataAnswers.answeredAt
					})
					.from(metadataAnswers)
					.where(
						and(
							eq(metadataAnswers.organizationId, organizationId),
							eq(metadataAnswers.conversationId, conversationId),
							eq(metadataAnswers.flowCardId, flowCardId)
						)
					)
					.orderBy(desc(metadataAnswers.answeredAt), asc(metadataAnswers.id));

		const participantIds = [...new Set(responseRows.map((row) => row.participantId))];
		const participantRows =
			participantIds.length > 0
				? await organizationDatabase
						.select({
							id: participants.id,
							memberId: participants.memberId
						})
						.from(participants)
						.where(
							and(
								eq(participants.organizationId, organizationId),
								inArray(participants.id, participantIds)
							)
						)
				: [];
		const memberIds = participantRows
			.map((participant) => participant.memberId)
			.filter((id): id is string => Boolean(id));
		const memberRows =
			memberIds.length > 0
				? await controlDatabase
						.select({
							memberId: member.id,
							name: user.name,
							email: user.email
						})
						.from(member)
						.innerJoin(user, eq(user.id, member.userId))
						.where(and(eq(member.organizationId, organizationId), inArray(member.id, memberIds)))
				: [];
		const memberById = new Map(memberRows.map((row) => [row.memberId, row]));
		const respondentByParticipantId = new Map(
			participantRows.map((participant) => {
				const resolved = participant.memberId ? memberById.get(participant.memberId) : undefined;
				return [
					participant.id,
					resolved
						? {
								status: 'identified' as const,
								name: resolved.name,
								email: resolved.email
							}
						: { status: 'anonymous' as const, name: null, email: null }
				];
			})
		);

		return {
			status: 'ok' as const,
			card,
			answers: responseRows.map((row) => ({
				id: row.id,
				kind: row.kind,
				answer: row.answer,
				answeredAt: row.answeredAt,
				respondent: respondentByParticipantId.get(row.participantId) ?? {
					status: 'anonymous' as const,
					name: null,
					email: null
				}
			}))
		};
	},

	async findConversationFlowCardById(
		organizationId: string,
		conversationId: string,
		flowCardId: string
	) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			flow: ['read']
		});
		const [[flowCard], [answer]] = await Promise.all([
			organizationDatabase
				.select({
					id: conversationFlowCards.id,
					number: conversationFlowCards.number,
					kind: conversationFlowCards.kind,
					status: conversationFlowCards.status,
					position: conversationFlowCards.position,
					config: conversationFlowCards.config,
					createdAt: conversationFlowCards.createdAt,
					updatedAt: conversationFlowCards.updatedAt
				})
				.from(conversationFlowCards)
				.where(
					and(
						eq(conversationFlowCards.organizationId, organizationId),
						eq(conversationFlowCards.conversationId, conversationId),
						eq(conversationFlowCards.id, flowCardId)
					)
				)
				.limit(1),
			organizationDatabase
				.select({ id: metadataAnswers.id })
				.from(metadataAnswers)
				.where(
					and(
						eq(metadataAnswers.organizationId, organizationId),
						eq(metadataAnswers.conversationId, conversationId),
						eq(metadataAnswers.flowCardId, flowCardId)
					)
				)
				.limit(1)
		]);

		return flowCard ? { ...flowCard, hasAnswers: Boolean(answer) } : undefined;
	},

	async findCardAtPosition(organizationId: string, conversationId: string, position: number) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			flow: ['manage']
		});
		const [[flowCard], [statement]] = await Promise.all([
			organizationDatabase
				.select({ id: conversationFlowCards.id })
				.from(conversationFlowCards)
				.where(
					and(
						eq(conversationFlowCards.organizationId, organizationId),
						eq(conversationFlowCards.conversationId, conversationId),
						eq(conversationFlowCards.status, 'active'),
						eq(conversationFlowCards.position, position)
					)
				)
				.limit(1),
			organizationDatabase
				.select({ id: statements.id })
				.from(statements)
				.where(
					and(
						eq(statements.organizationId, organizationId),
						eq(statements.conversationId, conversationId),
						eq(statements.status, 'published'),
						eq(statements.position, position)
					)
				)
				.limit(1)
		]);

		return flowCard
			? { subjectType: 'flow-card' as const, id: flowCard.id }
			: statement
				? { subjectType: 'statement' as const, id: statement.id }
				: undefined;
	},

	async createConversationFlowCard(input: {
		organizationId: string;
		conversationId: string;
		kind:
			| 'agreement'
			| 'single-select'
			| 'multiple-select'
			| 'short-text'
			| 'long-text'
			| 'email'
			| 'consent'
			| 'text'
			| 'sign-in'
			| 'cluster-result'
			| 'rating';
		position: number | null;
		config: Record<string, unknown>;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			flow: ['manage']
		});
		const id = crypto.randomUUID();
		const occurredAt = new Date();
		const cardValues = input;
		const cardInsert = organizationDatabase.insert(conversationFlowCards).values({
			id,
			...cardValues,
			status: 'active',
			createdAt: occurredAt,
			updatedAt: occurredAt
		});
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'conversation.flow-card.created',
			subjectType: 'flow-card',
			subjectId: id,
			data: {
				flowCard: {
					kind: input.kind,
					position: input.position,
					config: input.config,
					status: 'active'
				}
			},
			occurredAt
		});
		await organizationDatabase.batch([cardInsert, eventInsert]);
		return id;
	},

	async updateConversationFlowCard(input: {
		organizationId: string;
		conversationId: string;
		flowCardId: string;
		expectedUpdatedAt: Date;
		kind: OrganizationFlowCardKind;
		position: number | null;
		config: Record<string, unknown>;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			flow: ['manage']
		});
		const [[current], [answer]] = await Promise.all([
			organizationDatabase
				.select({
					id: conversationFlowCards.id,
					kind: conversationFlowCards.kind,
					status: conversationFlowCards.status,
					position: conversationFlowCards.position,
					config: conversationFlowCards.config,
					updatedAt: conversationFlowCards.updatedAt
				})
				.from(conversationFlowCards)
				.where(
					and(
						eq(conversationFlowCards.organizationId, input.organizationId),
						eq(conversationFlowCards.conversationId, input.conversationId),
						eq(conversationFlowCards.id, input.flowCardId),
						eq(conversationFlowCards.status, 'active')
					)
				)
				.limit(1),
			organizationDatabase
				.select({ id: metadataAnswers.id })
				.from(metadataAnswers)
				.where(
					and(
						eq(metadataAnswers.organizationId, input.organizationId),
						eq(metadataAnswers.conversationId, input.conversationId),
						eq(metadataAnswers.flowCardId, input.flowCardId)
					)
				)
				.limit(1)
		]);
		if (!current) return { status: 'not-found' as const };
		if (current.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			return { status: 'stale' as const };
		}

		const resolved = resolveOrganizationFlowCardUpdate({
			currentKind: current.kind,
			nextKind: input.kind,
			currentConfig: current.config,
			nextConfig: input.config,
			hasAnswers: Boolean(answer)
		});
		if (resolved.status === 'kind-change') return { status: 'kind-change' as const };
		if (resolved.status === 'locked') return { status: 'locked' as const };

		if (input.position !== null) {
			const [[occupiedFlowCard], [occupiedStatement]] = await Promise.all([
				organizationDatabase
					.select({ id: conversationFlowCards.id })
					.from(conversationFlowCards)
					.where(
						and(
							eq(conversationFlowCards.organizationId, input.organizationId),
							eq(conversationFlowCards.conversationId, input.conversationId),
							eq(conversationFlowCards.status, 'active'),
							eq(conversationFlowCards.position, input.position)
						)
					)
					.limit(1),
				organizationDatabase
					.select({ id: statements.id })
					.from(statements)
					.where(
						and(
							eq(statements.organizationId, input.organizationId),
							eq(statements.conversationId, input.conversationId),
							eq(statements.status, 'published'),
							eq(statements.position, input.position)
						)
					)
					.limit(1)
			]);
			if ((occupiedFlowCard && occupiedFlowCard.id !== current.id) || occupiedStatement) {
				return { status: 'position-occupied' as const };
			}
		}

		const before = {
			kind: current.kind,
			position: current.position,
			config: current.config,
			status: 'active' as const
		};
		const after = {
			kind: current.kind,
			position: input.position,
			config: resolved.config,
			status: 'active' as const
		};
		if (JSON.stringify(before) === JSON.stringify(after)) {
			return { status: 'updated' as const, id: current.id };
		}

		const occurredAt = new Date();
		const cardUpdate = organizationDatabase
			.update(conversationFlowCards)
			.set({
				position: input.position,
				config: resolved.config,
				updatedAt: occurredAt
			})
			.where(
				and(
					eq(conversationFlowCards.id, current.id),
					eq(conversationFlowCards.status, 'active'),
					eq(conversationFlowCards.updatedAt, input.expectedUpdatedAt)
				)
			);
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'conversation.flow-card.updated',
			subjectType: 'flow-card',
			subjectId: current.id,
			data: { flowCard: { before, after } },
			occurredAt
		});
		await organizationDatabase.batch([cardUpdate, eventInsert]);
		return { status: 'updated' as const, id: current.id };
	},

	async replaceConversationFlowCard(input: {
		organizationId: string;
		conversationId: string;
		flowCardId: string;
		expectedUpdatedAt: Date;
		kind:
			| 'agreement'
			| 'single-select'
			| 'multiple-select'
			| 'short-text'
			| 'long-text'
			| 'email'
			| 'consent'
			| 'text'
			| 'sign-in'
			| 'cluster-result'
			| 'rating';
		position: number | null;
		config: Record<string, unknown>;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			flow: ['manage']
		});
		const [current] = await organizationDatabase
			.select({
				id: conversationFlowCards.id,
				kind: conversationFlowCards.kind,
				status: conversationFlowCards.status,
				position: conversationFlowCards.position,
				config: conversationFlowCards.config,
				updatedAt: conversationFlowCards.updatedAt
			})
			.from(conversationFlowCards)
			.where(
				and(
					eq(conversationFlowCards.organizationId, input.organizationId),
					eq(conversationFlowCards.conversationId, input.conversationId),
					eq(conversationFlowCards.id, input.flowCardId),
					eq(conversationFlowCards.status, 'active')
				)
			)
			.limit(1);
		if (!current) return { status: 'not-found' as const };
		if (current.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			return { status: 'stale' as const };
		}
		if (input.position !== null) {
			const [[occupiedFlowCard], [occupiedStatement]] = await Promise.all([
				organizationDatabase
					.select({ id: conversationFlowCards.id })
					.from(conversationFlowCards)
					.where(
						and(
							eq(conversationFlowCards.organizationId, input.organizationId),
							eq(conversationFlowCards.conversationId, input.conversationId),
							eq(conversationFlowCards.status, 'active'),
							eq(conversationFlowCards.position, input.position)
						)
					)
					.limit(1),
				organizationDatabase
					.select({ id: statements.id })
					.from(statements)
					.where(
						and(
							eq(statements.organizationId, input.organizationId),
							eq(statements.conversationId, input.conversationId),
							eq(statements.status, 'published'),
							eq(statements.position, input.position)
						)
					)
					.limit(1)
			]);
			if ((occupiedFlowCard && occupiedFlowCard.id !== current.id) || occupiedStatement) {
				return { status: 'position-occupied' as const };
			}
		}

		const replacementId = crypto.randomUUID();
		const occurredAt = new Date();
		const archive = organizationDatabase
			.update(conversationFlowCards)
			.set({ status: 'archived', updatedAt: occurredAt })
			.where(
				and(
					eq(conversationFlowCards.id, current.id),
					eq(conversationFlowCards.status, 'active'),
					eq(conversationFlowCards.updatedAt, input.expectedUpdatedAt)
				)
			);
		const replacement = organizationDatabase.insert(conversationFlowCards).values({
			id: replacementId,
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			kind: input.kind,
			status: 'active',
			position: input.position,
			config: input.config,
			createdAt: occurredAt,
			updatedAt: occurredAt
		});
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'conversation.flow-card.replaced',
			subjectType: 'flow-card',
			subjectId: current.id,
			data: {
				flowCard: {
					replacementId,
					before: {
						kind: current.kind,
						position: current.position,
						config: current.config,
						status: 'active'
					},
					after: {
						kind: input.kind,
						position: input.position,
						config: input.config,
						status: 'active'
					}
				}
			},
			occurredAt
		});
		await organizationDatabase.batch([archive, replacement, eventInsert]);
		return { status: 'replaced' as const, id: replacementId };
	},

	async reorderConversationFlowCard(input: {
		organizationId: string;
		conversationId: string;
		flowCardId: string;
		expectedUpdatedAt: Date;
		direction: 'up' | 'down';
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			flow: ['manage']
		});
		const cards = await organizationDatabase
			.select({
				id: conversationFlowCards.id,
				position: conversationFlowCards.position,
				updatedAt: conversationFlowCards.updatedAt
			})
			.from(conversationFlowCards)
			.where(
				and(
					eq(conversationFlowCards.organizationId, input.organizationId),
					eq(conversationFlowCards.conversationId, input.conversationId),
					eq(conversationFlowCards.status, 'active'),
					sql`${conversationFlowCards.position} is not null`
				)
			)
			.orderBy(asc(conversationFlowCards.position), asc(conversationFlowCards.id));
		const currentIndex = cards.findIndex((card) => card.id === input.flowCardId);
		if (currentIndex < 0) return { status: 'not-found' as const };
		const current = cards[currentIndex];
		if (!current || current.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			return { status: 'stale' as const };
		}
		const adjacent = cards[currentIndex + (input.direction === 'up' ? -1 : 1)];
		if (!adjacent || current.position === null || adjacent.position === null) {
			return { status: 'boundary' as const };
		}

		const occurredAt = new Date();
		const currentUpdate = organizationDatabase
			.update(conversationFlowCards)
			.set({ position: adjacent.position, updatedAt: occurredAt })
			.where(
				and(
					eq(conversationFlowCards.id, current.id),
					eq(conversationFlowCards.updatedAt, current.updatedAt)
				)
			);
		const adjacentUpdate = organizationDatabase
			.update(conversationFlowCards)
			.set({ position: current.position, updatedAt: occurredAt })
			.where(
				and(
					eq(conversationFlowCards.id, adjacent.id),
					eq(conversationFlowCards.updatedAt, adjacent.updatedAt)
				)
			);
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'conversation.flow-card.reordered',
			subjectType: 'flow-card',
			subjectId: current.id,
			data: {
				flowCard: {
					positionBefore: current.position,
					positionAfter: adjacent.position,
					swappedWithCardId: adjacent.id
				}
			},
			occurredAt
		});
		await organizationDatabase.batch([currentUpdate, adjacentUpdate, eventInsert]);
		return { status: 'reordered' as const };
	},

	async archiveConversationFlowCard(input: {
		organizationId: string;
		conversationId: string;
		flowCardId: string;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			flow: ['manage']
		});
		const [current] = await organizationDatabase
			.select({
				id: conversationFlowCards.id,
				kind: conversationFlowCards.kind,
				position: conversationFlowCards.position,
				config: conversationFlowCards.config,
				updatedAt: conversationFlowCards.updatedAt
			})
			.from(conversationFlowCards)
			.where(
				and(
					eq(conversationFlowCards.organizationId, input.organizationId),
					eq(conversationFlowCards.conversationId, input.conversationId),
					eq(conversationFlowCards.id, input.flowCardId),
					eq(conversationFlowCards.status, 'active')
				)
			)
			.limit(1);
		if (!current) return { status: 'not-found' as const };
		if (current.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			return { status: 'stale' as const };
		}

		const occurredAt = new Date();
		const archive = organizationDatabase
			.update(conversationFlowCards)
			.set({ status: 'archived', updatedAt: occurredAt })
			.where(
				and(
					eq(conversationFlowCards.id, current.id),
					eq(conversationFlowCards.updatedAt, current.updatedAt)
				)
			);
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'conversation.flow-card.archived',
			subjectType: 'flow-card',
			subjectId: current.id,
			data: {
				flowCard: {
					kind: current.kind,
					position: current.position,
					config: current.config,
					statusBefore: 'active',
					statusAfter: 'archived'
				}
			},
			occurredAt
		});
		await organizationDatabase.batch([archive, eventInsert]);
		return { status: 'archived' as const };
	},

	async transitionConversationStatus(input: {
		organizationId: string;
		conversationId: string;
		status: ConversationLifecycleTarget;
		expectedStatus: ConversationLifecycleStatus;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			conversation: ['publish']
		});
		const [current] = await organizationDatabase
			.select({ status: conversations.status, updatedAt: conversations.updatedAt })
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, input.organizationId),
					eq(conversations.id, input.conversationId)
				)
			)
			.limit(1);
		if (!current) return { status: 'not-found' as const };
		if (
			current.status !== input.expectedStatus ||
			current.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()
		) {
			return { status: 'conflict' as const };
		}
		if (!canTransitionConversationStatus(input.expectedStatus, input.status)) {
			return { status: 'invalid-transition' as const, statusBefore: current.status };
		}

		const occurredAt = new Date();
		const eventRecord =
			input.status === 'open'
				? createOrganizationEventRecord({
						organizationId: input.organizationId,
						conversationId: input.conversationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'conversation.opened',
						subjectType: 'conversation',
						subjectId: input.conversationId,
						data: {
							conversation: {
								statusBefore: current.status as 'draft' | 'closed',
								statusAfter: 'open'
							}
						},
						occurredAt
					})
				: input.status === 'closed'
					? createOrganizationEventRecord({
							organizationId: input.organizationId,
							conversationId: input.conversationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'conversation.closed',
							subjectType: 'conversation',
							subjectId: input.conversationId,
							data: {
								conversation: {
									statusBefore: current.status as 'draft' | 'open',
									statusAfter: 'closed'
								}
							},
							occurredAt
						})
					: createOrganizationEventRecord({
							organizationId: input.organizationId,
							conversationId: input.conversationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'conversation.returned-to-draft',
							subjectType: 'conversation',
							subjectId: input.conversationId,
							data: {
								conversation: { statusBefore: 'open', statusAfter: 'draft' }
							},
							occurredAt
						});
		const unchangedConversation = and(
			eq(conversations.organizationId, input.organizationId),
			eq(conversations.id, input.conversationId),
			eq(conversations.status, input.expectedStatus),
			eq(conversations.updatedAt, input.expectedUpdatedAt)
		);
		const eventInsert = organizationDatabase.insert(organizationEvents).select(
			organizationDatabase
				.select({
					id: sql<string>`${eventRecord.id}`.as('id'),
					organizationId: sql<string>`${eventRecord.organizationId}`.as('organization_id'),
					conversationId: conversations.id,
					actorType: sql<'user'>`${eventRecord.actorType}`.as('actor_type'),
					actorId: sql<string>`${eventRecord.actorId}`.as('actor_id'),
					eventType: sql<OrganizationEventType>`${eventRecord.eventType}`.as('event_type'),
					subjectType: sql<'conversation'>`${eventRecord.subjectType}`.as('subject_type'),
					subjectId: conversations.id,
					visibility: sql<OrganizationEventVisibility>`${eventRecord.visibility}`.as('visibility'),
					retentionClass: sql<OrganizationEventRetentionClass>`${eventRecord.retentionClass}`.as(
						'retention_class'
					),
					data: sql<Record<string, unknown>>`${JSON.stringify(eventRecord.data)}::jsonb`.as('data'),
					occurredAt: sql<Date>`${eventRecord.occurredAt.getTime()}`.as('occurred_at')
				})
				.from(conversations)
				.where(unchangedConversation)
		);
		const conversationUpdate = organizationDatabase
			.update(conversations)
			.set({ status: input.status, updatedAt: occurredAt })
			.where(unchangedConversation);

		// The conditional event and status update share one D1 batch. A concurrent
		// mutation changes updated_at, so neither operation can apply from stale state.
		const [eventResult] = await organizationDatabase.batch([eventInsert, conversationUpdate]);
		if (eventResult.meta.changes !== 1) return { status: 'conflict' as const };
		return {
			status: 'changed' as const,
			statusBefore: current.status,
			statusAfter: input.status,
			eventId: eventRecord.id
		};
	},

	async updateConversationSettings(
		organizationId: string,
		conversationId: string,
		values: {
			title: string;
			description: string | null;
			coverImage: string | null;
			votingContent: LocalizedConversationSurfaceContent;
			reportContent: LocalizedConversationSurfaceContent;
			defaultLanguage: string;
			additionalLanguages: string[];
			accessMode: 'public_listed' | 'public_unlisted' | 'private';
			authenticationRequired: boolean;
			participantStatementsEnabled: boolean;
			pendingStatementsVisible: boolean;
			butterflyEnabled: boolean;
			votingButtons: VotingButtonConfiguration | null;
		}
	) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			conversation: ['update']
		});
		const [[currentConversation], currentContentRows] = await Promise.all([
			organizationDatabase
				.select({
					title: conversations.title,
					description: conversations.description,
					coverImage: conversations.coverImage,
					defaultLanguage: conversations.defaultLanguage,
					additionalLanguages: conversations.additionalLanguages,
					accessMode: conversations.accessMode,
					authenticationRequired: conversations.authenticationRequired,
					participantStatementsEnabled: conversations.participantStatementsEnabled,
					pendingStatementsVisible: conversations.pendingStatementsVisible,
					butterflyEnabled: conversations.butterflyEnabled,
					votingButtons: conversations.votingButtons
				})
				.from(conversations)
				.where(
					and(
						eq(conversations.organizationId, organizationId),
						eq(conversations.id, conversationId)
					)
				)
				.limit(1),
			organizationDatabase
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
						eq(conversationSurfaceContent.conversationId, conversationId)
					)
				)
		]);
		if (!currentConversation) return undefined;

		const languages = [values.defaultLanguage, ...values.additionalLanguages];
		const votingContent = normalizeConversationSurfaceContent(values.votingContent, languages);
		const reportContent = normalizeConversationSurfaceContent(values.reportContent, languages);
		const currentVotingContent = normalizeConversationSurfaceContent(
			Object.fromEntries(
				currentContentRows
					.filter(({ surface }) => surface === 'voting')
					.map(({ language, headerMarkdown, footerMarkdown }) => [
						language,
						{ headerMarkdown, footerMarkdown }
					])
			),
			languages
		);
		const currentReportContent = normalizeConversationSurfaceContent(
			Object.fromEntries(
				currentContentRows
					.filter(({ surface }) => surface === 'report')
					.map(({ language, headerMarkdown, footerMarkdown }) => [
						language,
						{ headerMarkdown, footerMarkdown }
					])
			),
			languages
		);
		const conversationValues = {
			title: values.title,
			description: values.description,
			coverImage: values.coverImage,
			defaultLanguage: values.defaultLanguage,
			additionalLanguages: values.additionalLanguages,
			accessMode: values.accessMode,
			authenticationRequired: values.authenticationRequired,
			participantStatementsEnabled: values.participantStatementsEnabled,
			pendingStatementsVisible: values.pendingStatementsVisible,
			butterflyEnabled: values.butterflyEnabled,
			votingButtons: values.votingButtons
		};
		const before = {
			...currentConversation,
			votingContent: currentVotingContent,
			reportContent: currentReportContent
		};
		const after = { ...conversationValues, votingContent, reportContent };
		if (JSON.stringify(before) === JSON.stringify(after)) return { changed: false };

		const occurredAt = new Date();
		const conversationUpdate = organizationDatabase
			.update(conversations)
			.set({ ...conversationValues, updatedAt: occurredAt })
			.where(
				and(eq(conversations.organizationId, organizationId), eq(conversations.id, conversationId))
			);
		const contentDelete = organizationDatabase
			.delete(conversationSurfaceContent)
			.where(
				and(
					eq(conversationSurfaceContent.organizationId, organizationId),
					eq(conversationSurfaceContent.conversationId, conversationId),
					inArray(conversationSurfaceContent.surface, ['voting', 'report'])
				)
			);
		const contentInserts = (
			[
				['voting', votingContent],
				['report', reportContent]
			] as const
		).flatMap(([surface, localizedContent]) =>
			Object.entries(localizedContent)
				.filter(([, content]) => content.headerMarkdown !== null || content.footerMarkdown !== null)
				.map(([language, content]) =>
					organizationDatabase.insert(conversationSurfaceContent).values({
						organizationId,
						conversationId,
						surface,
						language,
						...content
					})
				)
		);
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId,
			conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'conversation.settings.updated',
			subjectType: 'conversation',
			subjectId: conversationId,
			data: { conversation: { before, after } },
			occurredAt
		});
		await organizationDatabase.batch([
			conversationUpdate,
			contentDelete,
			...contentInserts,
			eventInsert
		]);
		return { changed: true };
	},

	async listPendingStatements(organizationId: string, conversationId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			statement: ['moderate'],
			participantData: ['read']
		});
		const statementRows = await organizationDatabase
			.select({
				id: statements.id,
				number: statements.number,
				participantId: statements.participantId,
				body: statements.body,
				createdAt: statements.createdAt
			})
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId),
					eq(statements.status, 'draft')
				)
			)
			.orderBy(asc(statements.createdAt), asc(statements.id));

		const moderationByStatementId = await loadStatementModerationAssessments(
			organizationDatabase,
			organizationId,
			conversationId,
			statementRows.map((statement) => statement.id)
		);
		const withModeration = <T extends { id: string }>(row: T) => ({
			...row,
			moderation: moderationByStatementId.get(row.id) ?? null
		});
		const participantIds = statementRows
			.map((statement) => statement.participantId)
			.filter((id): id is string => Boolean(id));
		if (participantIds.length === 0) {
			return statementRows
				.map((row) => {
					const { participantId, ...statement } = row;
					void participantId;
					return { ...withModeration(statement), author: null };
				})
				.sort(compareModerationQueue);
		}

		const participantRows = await organizationDatabase
			.select({ id: participants.id, memberId: participants.memberId })
			.from(participants)
			.where(
				and(
					eq(participants.organizationId, organizationId),
					inArray(participants.id, participantIds)
				)
			);
		const memberIds = participantRows
			.map((participant) => participant.memberId)
			.filter((id): id is string => Boolean(id));
		const memberRows =
			memberIds.length > 0
				? await controlDatabase
						.select({
							memberId: member.id,
							userId: member.userId,
							name: user.name,
							email: user.email,
							image: user.image,
							avatarSeed: user.avatarSeed
						})
						.from(member)
						.innerJoin(user, eq(user.id, member.userId))
						.where(and(eq(member.organizationId, organizationId), inArray(member.id, memberIds)))
				: [];
		const memberById = new Map(
			memberRows.map((resolvedMember) => [resolvedMember.memberId, resolvedMember])
		);
		const authorByParticipantId = new Map(
			participantRows.map((participant) => [
				participant.id,
				participant.memberId ? (memberById.get(participant.memberId) ?? null) : null
			])
		);

		return statementRows
			.map(({ participantId, ...statement }) => ({
				...withModeration(statement),
				author: participantId ? (authorByParticipantId.get(participantId) ?? null) : null
			}))
			.sort(compareModerationQueue);
	},

	async moderateStatement(input: {
		organizationId: string;
		conversationId: string;
		statementId: string;
		decision: 'published' | 'rejected';
		expectedStatus?: 'draft' | 'published';
		rejectionType: string | null;
		rejectionComment: string | null;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			statement: ['moderate']
		});
		// A precondition, not authority: legacy/queue callers may only review drafts.
		const expectedStatus = input.expectedStatus ?? 'draft';
		if (
			(expectedStatus !== 'draft' && expectedStatus !== 'published') ||
			(input.decision !== 'published' && input.decision !== 'rejected') ||
			(expectedStatus === 'published' && input.decision !== 'rejected')
		)
			return undefined;
		const moderatedByUserId = authorization.user.id;
		const [currentStatement] = await organizationDatabase
			.select({
				id: statements.id,
				body: statements.body,
				status: statements.status,
				rejectionComment: statements.rejectionComment,
				rejectionType: statements.rejectionType,
				updatedAt: statements.updatedAt
			})
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, input.organizationId),
					eq(statements.conversationId, input.conversationId),
					eq(statements.id, input.statementId),
					eq(statements.status, expectedStatus)
				)
			)
			.limit(1);
		if (!currentStatement || currentStatement.status !== expectedStatus) return undefined;

		if (
			input.decision === 'rejected' &&
			(!input.rejectionComment?.trim() || !input.rejectionType?.trim())
		)
			return undefined;
		const rejectionComment = input.decision === 'rejected' ? input.rejectionComment : null;
		const rejectionType = input.decision === 'rejected' ? input.rejectionType : null;
		const moderatedAt = new Date();
		const eventRecord =
			input.decision === 'published'
				? createOrganizationEventRecord({
						organizationId: input.organizationId,
						conversationId: input.conversationId,
						actorType: 'user',
						actorId: moderatedByUserId,
						eventType: 'statement.moderation.approved',
						subjectType: 'statement',
						subjectId: input.statementId,
						data: {
							statement: {
								body: currentStatement.body,
								statusBefore: 'draft',
								statusAfter: 'published',
								rejectionCommentBefore: currentStatement.rejectionComment,
								rejectionCommentAfter: null,
								rejectionTypeBefore: currentStatement.rejectionType,
								rejectionTypeAfter: null
							}
						},
						occurredAt: moderatedAt
					})
				: createOrganizationEventRecord({
						organizationId: input.organizationId,
						conversationId: input.conversationId,
						actorType: 'user',
						actorId: moderatedByUserId,
						eventType: 'statement.moderation.rejected',
						subjectType: 'statement',
						subjectId: input.statementId,
						data: {
							statement: {
								body: currentStatement.body,
								statusBefore: currentStatement.status,
								statusAfter: 'rejected',
								rejectionCommentBefore: currentStatement.rejectionComment,
								rejectionCommentAfter: input.rejectionComment!,
								rejectionTypeBefore: currentStatement.rejectionType,
								rejectionTypeAfter: input.rejectionType!
							}
						},
						occurredAt: moderatedAt
					});
		const unchangedStatement = and(
			eq(statements.organizationId, input.organizationId),
			eq(statements.conversationId, input.conversationId),
			eq(statements.id, input.statementId),
			eq(statements.status, currentStatement.status),
			eq(statements.updatedAt, currentStatement.updatedAt)
		);
		const eventInsert = organizationDatabase.insert(organizationEvents).select(
			organizationDatabase
				.select({
					id: sql<string>`${eventRecord.id}`.as('id'),
					organizationId: sql<string>`${eventRecord.organizationId}`.as('organization_id'),
					conversationId: sql<string>`${eventRecord.conversationId}`.as('conversation_id'),
					actorType: sql<'user'>`${eventRecord.actorType}`.as('actor_type'),
					actorId: sql<string>`${eventRecord.actorId}`.as('actor_id'),
					eventType: sql<OrganizationEventType>`${eventRecord.eventType}`.as('event_type'),
					subjectType: sql<'statement'>`${eventRecord.subjectType}`.as('subject_type'),
					subjectId: statements.id,
					visibility: sql<OrganizationEventVisibility>`${eventRecord.visibility}`.as('visibility'),
					retentionClass: sql<OrganizationEventRetentionClass>`${eventRecord.retentionClass}`.as(
						'retention_class'
					),
					data: sql<Record<string, unknown>>`${JSON.stringify(eventRecord.data)}::jsonb`.as('data'),
					occurredAt: sql<Date>`${eventRecord.occurredAt.getTime()}`.as('occurred_at')
				})
				.from(statements)
				.where(unchangedStatement)
				.for('update')
		);
		const statementUpdate = organizationDatabase
			.update(statements)
			.set({
				status: input.decision,
				rejectionComment,
				rejectionType,
				moderatedByUserId,
				moderatedAt
			})
			.where(unchangedStatement);

		// The batch commits/rolls back together. Lock the source row in the event
		// SELECT so competing reviewers cannot both append before either updates it.
		// PostgreSQL rechecks the status/revision predicate after waiting for the lock.
		const [eventResult] = await organizationDatabase.batch([eventInsert, statementUpdate]);
		if (eventResult.meta.changes !== 1) return undefined;
		return { id: currentStatement.id, eventId: eventRecord.id };
	},

	async saveStatementTranslation(input: {
		organizationId: string;
		conversationId: string;
		statementId: string;
		language: string;
		body: string;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			statement: ['moderate']
		});
		const language = canonicalizeLanguage(input.language);
		const body = input.body.trim();
		if (!language || !body || body.length > 20_000) return { status: 'invalid' as const };

		const [[statement], [conversation], [existing]] = await Promise.all([
			organizationDatabase
				.select({ originalLanguage: statements.originalLanguage })
				.from(statements)
				.where(
					and(
						eq(statements.organizationId, input.organizationId),
						eq(statements.conversationId, input.conversationId),
						eq(statements.id, input.statementId)
					)
				)
				.limit(1),
			organizationDatabase
				.select({
					defaultLanguage: conversations.defaultLanguage,
					additionalLanguages: conversations.additionalLanguages
				})
				.from(conversations)
				.where(
					and(
						eq(conversations.organizationId, input.organizationId),
						eq(conversations.id, input.conversationId)
					)
				)
				.limit(1),
			organizationDatabase
				.select({ id: statementTranslations.id, body: statementTranslations.body })
				.from(statementTranslations)
				.where(
					and(
						eq(statementTranslations.organizationId, input.organizationId),
						eq(statementTranslations.conversationId, input.conversationId),
						eq(statementTranslations.statementId, input.statementId),
						eq(statementTranslations.language, language)
					)
				)
				.limit(1)
		]);
		if (!statement || !conversation) return { status: 'not-found' as const };
		const originalLanguage =
			canonicalizeLanguage(statement.originalLanguage) ?? conversation.defaultLanguage;
		const configuredLanguages = [
			conversation.defaultLanguage,
			...conversation.additionalLanguages
		].map((configured) => canonicalizeLanguage(configured)?.toLowerCase());
		if (
			language.toLowerCase() === originalLanguage.toLowerCase() ||
			!configuredLanguages.includes(language.toLowerCase())
		) {
			return { status: 'invalid-language' as const };
		}
		if (existing?.body === body) return { status: 'unchanged' as const, id: existing.id };

		const id = existing?.id ?? crypto.randomUUID();
		const occurredAt = new Date();
		const translationWrite = existing
			? organizationDatabase
					.update(statementTranslations)
					.set({ label: getLanguageDisplayName(language, language), body })
					.where(
						and(
							eq(statementTranslations.organizationId, input.organizationId),
							eq(statementTranslations.conversationId, input.conversationId),
							eq(statementTranslations.statementId, input.statementId),
							eq(statementTranslations.id, id)
						)
					)
			: organizationDatabase.insert(statementTranslations).values({
					id,
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					statementId: input.statementId,
					language,
					label: getLanguageDisplayName(language, language),
					body,
					createdAt: occurredAt
				});
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'statement.translation.saved',
			subjectType: 'statement',
			subjectId: input.statementId,
			data: {
				statementTranslation: {
					language,
					bodyBefore: existing?.body ?? null,
					bodyAfter: body
				}
			},
			occurredAt
		});
		await organizationDatabase.batch([translationWrite, eventInsert]);
		return { status: existing ? ('updated' as const) : ('created' as const), id };
	},

	async deleteStatementTranslation(input: {
		organizationId: string;
		conversationId: string;
		statementId: string;
		language: string;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			statement: ['moderate']
		});
		const language = canonicalizeLanguage(input.language);
		if (!language) return { status: 'invalid' as const };
		const [existing] = await organizationDatabase
			.select({ id: statementTranslations.id, body: statementTranslations.body })
			.from(statementTranslations)
			.where(
				and(
					eq(statementTranslations.organizationId, input.organizationId),
					eq(statementTranslations.conversationId, input.conversationId),
					eq(statementTranslations.statementId, input.statementId),
					eq(statementTranslations.language, language)
				)
			)
			.limit(1);
		if (!existing) return { status: 'not-found' as const };

		const occurredAt = new Date();
		const translationDelete = organizationDatabase
			.delete(statementTranslations)
			.where(
				and(
					eq(statementTranslations.organizationId, input.organizationId),
					eq(statementTranslations.conversationId, input.conversationId),
					eq(statementTranslations.statementId, input.statementId),
					eq(statementTranslations.id, existing.id)
				)
			);
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'statement.translation.deleted',
			subjectType: 'statement',
			subjectId: input.statementId,
			data: { statementTranslation: { language, bodyBefore: existing.body } },
			occurredAt
		});
		await organizationDatabase.batch([translationDelete, eventInsert]);
		return { status: 'deleted' as const };
	},

	async findStatementById(organizationId: string, conversationId: string, statementId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			statement: ['read']
		});
		const [statement] = await organizationDatabase
			.select({
				id: statements.id,
				number: statements.number,
				participantId: statements.participantId,
				body: statements.body,
				originalLanguage: statements.originalLanguage,
				authorName: statements.authorName,
				authorAvatarUrl: statements.authorAvatarUrl,
				status: statements.status,
				rejectionComment: statements.rejectionComment,
				rejectionType: statements.rejectionType,
				moderatedByUserId: statements.moderatedByUserId,
				moderatedAt: statements.moderatedAt,
				position: statements.position,
				createdAt: statements.createdAt,
				updatedAt: statements.updatedAt
			})
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId),
					eq(statements.id, statementId)
				)
			)
			.limit(1);
		if (!statement) return undefined;

		const canReadParticipantData = await authorization.hasConversationPermission(
			organizationId,
			conversationId,
			{ participantData: ['read'] }
		);
		let memberAuthor:
			| {
					userId: string;
					name: string;
					email: string;
					image: string | null;
					avatarSeed: string | null;
			  }
			| undefined;
		if (canReadParticipantData && statement.participantId) {
			const [participant] = await organizationDatabase
				.select({ memberId: participants.memberId })
				.from(participants)
				.where(
					and(
						eq(participants.organizationId, organizationId),
						eq(participants.id, statement.participantId)
					)
				)
				.limit(1);
			if (participant?.memberId) {
				[memberAuthor] = await controlDatabase
					.select({
						userId: user.id,
						name: user.name,
						email: user.email,
						image: user.image,
						avatarSeed: user.avatarSeed
					})
					.from(member)
					.innerJoin(user, eq(user.id, member.userId))
					.where(
						and(eq(member.organizationId, organizationId), eq(member.id, participant.memberId))
					)
					.limit(1);
			}
		}

		const [moderator] =
			canReadParticipantData && statement.moderatedByUserId
				? await controlDatabase
						.select({ name: user.name, email: user.email, image: user.image })
						.from(user)
						.where(eq(user.id, statement.moderatedByUserId))
						.limit(1)
				: [];
		const [translations, [voteSummary], [moderation]] = await Promise.all([
			organizationDatabase
				.select({
					id: statementTranslations.id,
					language: statementTranslations.language,
					label: statementTranslations.label,
					body: statementTranslations.body,
					createdAt: statementTranslations.createdAt
				})
				.from(statementTranslations)
				.where(
					and(
						eq(statementTranslations.organizationId, organizationId),
						eq(statementTranslations.conversationId, conversationId),
						eq(statementTranslations.statementId, statementId)
					)
				)
				.orderBy(asc(statementTranslations.language)),
			organizationDatabase
				.select({
					total: count(),
					agree: sql<number>`sum(case when ${votes.value} = 'agree' then 1 else 0 end)`,
					disagree: sql<number>`sum(case when ${votes.value} = 'disagree' then 1 else 0 end)`,
					skip: sql<number>`sum(case when ${votes.value} = 'skip' then 1 else 0 end)`
				})
				.from(votes)
				.leftJoin(voteInvalidations, eq(voteInvalidations.voteId, votes.id))
				.where(
					and(
						eq(votes.organizationId, organizationId),
						eq(votes.conversationId, conversationId),
						eq(votes.statementId, statementId),
						isNull(voteInvalidations.voteId)
					)
				),
			organizationDatabase
				.select({
					status: statementModerationAssessments.status,
					verdict: statementModerationAssessments.verdict,
					reasons: statementModerationAssessments.reasons,
					confidence: statementModerationAssessments.confidence,
					model: statementModerationAssessments.model,
					error: statementModerationAssessments.error,
					assessedAt: statementModerationAssessments.assessedAt
				})
				.from(statementModerationAssessments)
				.where(
					and(
						eq(statementModerationAssessments.organizationId, organizationId),
						eq(statementModerationAssessments.conversationId, conversationId),
						eq(statementModerationAssessments.statementId, statementId)
					)
				)
				.limit(1)
		]);

		return {
			...statement,
			authorName: canReadParticipantData ? statement.authorName : null,
			authorAvatarUrl: canReadParticipantData ? statement.authorAvatarUrl : null,
			rejectionComment: canReadParticipantData ? statement.rejectionComment : null,
			rejectionType: canReadParticipantData ? statement.rejectionType : null,
			moderatedByUserId: canReadParticipantData ? statement.moderatedByUserId : null,
			author: memberAuthor
				? { ...memberAuthor, kind: 'member' as const }
				: canReadParticipantData && statement.authorName
					? {
							name: statement.authorName,
							email: null,
							image: statement.authorAvatarUrl,
							kind: 'provided' as const
						}
					: null,
			moderator: moderator ?? null,
			moderation: moderation
				? {
						status: moderation.status,
						verdict: moderation.verdict,
						reasons: moderation.reasons,
						confidence: moderation.confidence,
						model: moderation.model,
						error: moderation.error,
						assessedAt: moderation.assessedAt
					}
				: null,
			translations,
			votes: {
				total: voteSummary?.total ?? 0,
				agree: Number(voteSummary?.agree ?? 0),
				disagree: Number(voteSummary?.disagree ?? 0),
				skip: Number(voteSummary?.skip ?? 0)
			}
		};
	},

	async createAdminStatement(input: {
		organizationId: string;
		conversationId: string;
		body: string;
		originalLanguage: string;
		translations?: { language: string; body: string }[];
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			statement: ['create']
		});
		const translations = input.translations ?? [];
		if (translations.length > 0) {
			await authorization.requireConversationPermission(
				input.organizationId,
				input.conversationId,
				{
					statement: ['moderate']
				}
			);
		}
		const parsedBody = statementBodySchema.safeParse(input.body);
		if (!parsedBody.success) return { status: 'invalid' as const };
		const body = parsedBody.data;
		const parsedTranslations: { language: string; body: string }[] = [];
		for (const translation of translations) {
			const language = canonicalizeLanguage(translation.language);
			const parsedTranslation = statementBodySchema.safeParse(translation.body);
			if (
				!language ||
				!parsedTranslation.success ||
				language.toLowerCase() === input.originalLanguage.toLowerCase()
			) {
				return { status: 'invalid-translation' as const };
			}
			parsedTranslations.push({ language, body: parsedTranslation.data });
		}
		const [moderationContext] = await organizationDatabase
			.select({ title: conversations.title })
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, input.organizationId),
					eq(conversations.id, input.conversationId)
				)
			)
			.limit(1);
		const id = crypto.randomUUID();
		const occurredAt = new Date();
		const statementInsert = organizationDatabase.insert(statements).values({
			id,
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			participantId: null,
			body,
			originalLanguage: input.originalLanguage,
			status: 'draft',
			createdAt: occurredAt,
			updatedAt: occurredAt
		});
		const eventInsert = createOrganizationEventInsert(organizationDatabase, {
			organizationId: input.organizationId,
			conversationId: input.conversationId,
			actorType: 'user',
			actorId: authorization.user.id,
			eventType: 'statement.submitted',
			subjectType: 'statement',
			subjectId: id,
			data: {
				statement: {
					body,
					originalLanguage: input.originalLanguage,
					translationLanguages: parsedTranslations.map((translation) => translation.language),
					status: 'draft'
				}
			},
			occurredAt
		});
		const translationWrites = parsedTranslations.flatMap((translation) => {
			const translationId = crypto.randomUUID();
			return [
				organizationDatabase.insert(statementTranslations).values({
					id: translationId,
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					statementId: id,
					language: translation.language,
					label: getLanguageDisplayName(translation.language, translation.language),
					body: translation.body,
					createdAt: occurredAt
				}),
				createOrganizationEventInsert(organizationDatabase, {
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'statement.translation.saved',
					subjectType: 'statement',
					subjectId: id,
					data: {
						statementTranslation: {
							language: translation.language,
							bodyBefore: null,
							bodyAfter: translation.body
						}
					},
					occurredAt
				})
			];
		});
		await organizationDatabase.batch([statementInsert, eventInsert, ...translationWrites]);
		// Advisory AI moderation runs in the background and never blocks creation.
		scheduleStatementModeration(() =>
			assessAndStoreStatementModeration(organizationDatabase, moderationService, {
				organizationId: input.organizationId,
				conversationId: input.conversationId,
				statementId: id,
				text: body,
				language: input.originalLanguage,
				conversationTitle: moderationContext?.title
			})
		);
		// Machine translation fills the remaining conversation languages in the background.
		scheduleStatementModeration(() =>
			translateMissingStatementLanguages(organizationDatabase, translationService, {
				organizationId: input.organizationId,
				conversationId: input.conversationId,
				statementId: id
			})
		);
		return { status: 'created' as const, id };
	},

	async listStatements(organizationId: string, conversationId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			statement: ['read']
		});
		const canReadParticipantData = await authorization.hasConversationPermission(
			organizationId,
			conversationId,
			{ participantData: ['read'] }
		);
		const rows = await organizationDatabase
			.select({
				id: statements.id,
				number: statements.number,
				body: statements.body,
				authorName: statements.authorName,
				status: statements.status,
				rejectionComment: statements.rejectionComment,
				rejectionType: statements.rejectionType,
				position: statements.position,
				createdAt: statements.createdAt
			})
			.from(statements)
			.where(
				and(
					eq(statements.organizationId, organizationId),
					eq(statements.conversationId, conversationId)
				)
			)
			.orderBy(asc(statements.position), desc(statements.createdAt));

		const moderationByStatementId = await loadStatementModerationAssessments(
			organizationDatabase,
			organizationId,
			conversationId,
			rows.map((statement) => statement.id)
		);
		return rows.map((statement) => ({
			...statement,
			authorName: canReadParticipantData ? statement.authorName : null,
			rejectionComment: canReadParticipantData ? statement.rejectionComment : null,
			rejectionType: canReadParticipantData ? statement.rejectionType : null,
			moderation: moderationByStatementId.get(statement.id) ?? null
		}));
	}
});

export type OrganizationsRepository = ReturnType<typeof createOrganizationsRepository>;
