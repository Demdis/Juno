import type { ControlDb } from '$lib/server/db/control/client';
import { member, organization } from '$lib/server/db/control/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationCardSubmissions,
	conversations,
	participants,
	statements,
	votes
} from '$lib/server/db/organization/schema';
import { and, desc, eq, inArray, max, or } from 'drizzle-orm';

export type ParticipantConversationHistoryItem = {
	organization: {
		name: string;
		slug: string;
	};
	conversation: {
		title: string;
		slug: string;
		status: 'open' | 'closed';
	};
};

type ParticipantScope = {
	organizationId: string;
	participantId: string;
};

type ActivityRow = ParticipantScope & {
	conversationId: string;
	participatedAt: Date;
};

const scopeCondition = <TOrganization, TParticipant>(
	scopes: ParticipantScope[],
	organizationColumn: TOrganization,
	participantColumn: TParticipant
) =>
	or(
		...scopes.map((scope) =>
			and(
				eq(organizationColumn as never, scope.organizationId),
				eq(participantColumn as never, scope.participantId)
			)
		)
	);

const latestActivity = (rows: ActivityRow[]) => {
	const byConversation = new Map<string, ActivityRow>();
	for (const row of rows) {
		const key = `${row.organizationId}:${row.conversationId}`;
		const current = byConversation.get(key);
		if (!current || row.participatedAt > current.participatedAt) byConversation.set(key, row);
	}
	return [...byConversation.values()];
};

type HistoryMembership = {
	organizationId: string;
	organizationName: string;
	organizationSlug: string;
};

type HistoryConversation = {
	id: string;
	organizationId: string;
	title: string;
	slug: string;
	status: 'draft' | 'open' | 'closed' | 'archived';
};

export const shapeParticipantConversationHistory = (
	memberships: HistoryMembership[],
	conversationRows: HistoryConversation[],
	activity: ActivityRow[],
	limit: number
): ParticipantConversationHistoryItem[] => {
	const organizations = new Map(
		memberships.map((membership) => [membership.organizationId, membership] as const)
	);
	const activityTimes = new Map(
		latestActivity(activity).map((item) => [
			`${item.organizationId}:${item.conversationId}`,
			item.participatedAt
		])
	);

	return conversationRows
		.flatMap((conversation) => {
			const owningOrganization = organizations.get(conversation.organizationId);
			if (
				!owningOrganization ||
				(conversation.status !== 'open' && conversation.status !== 'closed')
			) {
				return [];
			}
			const participatedAt = activityTimes.get(`${conversation.organizationId}:${conversation.id}`);
			if (!participatedAt) return [];
			return [
				{
					organization: {
						name: owningOrganization.organizationName,
						slug: owningOrganization.organizationSlug
					},
					conversation: {
						title: conversation.title,
						slug: conversation.slug,
						status: conversation.status
					},
					participatedAt
				}
			];
		})
		.sort(
			(left, right) =>
				right.participatedAt.getTime() - left.participatedAt.getTime() ||
				left.organization.name.localeCompare(right.organization.name) ||
				left.conversation.title.localeCompare(right.conversation.title) ||
				left.conversation.slug.localeCompare(right.conversation.slug)
		)
		.slice(0, limit)
		.map(({ organization, conversation }) => ({ organization, conversation }));
};

export const createParticipantHistoryRepository = (
	controlDatabase: ControlDb,
	organizationDatabase: OrganizationDb
) => ({
	async listForAccount(
		userId: string,
		options: { limit?: number } = {}
	): Promise<ParticipantConversationHistoryItem[]> {
		const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
		const memberships = await controlDatabase
			.select({
				memberId: member.id,
				organizationId: organization.id,
				organizationName: organization.name,
				organizationSlug: organization.slug
			})
			.from(member)
			.innerJoin(organization, eq(member.organizationId, organization.id))
			.where(eq(member.userId, userId));
		if (memberships.length === 0) return [];

		const membershipCondition = or(
			...memberships.map((membership) =>
				and(
					eq(participants.organizationId, membership.organizationId),
					eq(participants.memberId, membership.memberId)
				)
			)
		);
		const canonicalParticipants = await organizationDatabase
			.select({
				organizationId: participants.organizationId,
				participantId: participants.id
			})
			.from(participants)
			.where(and(eq(participants.status, 'active'), membershipCondition));
		if (canonicalParticipants.length === 0) return [];

		const mergedParticipants = await organizationDatabase
			.select({
				organizationId: participants.organizationId,
				participantId: participants.id
			})
			.from(participants)
			.where(
				and(
					eq(participants.status, 'merged'),
					or(
						...canonicalParticipants.map((participant) =>
							and(
								eq(participants.organizationId, participant.organizationId),
								eq(participants.mergedIntoId, participant.participantId)
							)
						)
					)
				)
			);
		const participantScopes = [...canonicalParticipants, ...mergedParticipants];

		const [voteActivity, cardActivity, statementActivity] = await Promise.all([
			organizationDatabase
				.select({
					organizationId: votes.organizationId,
					conversationId: votes.conversationId,
					participantId: votes.participantId,
					participatedAt: max(votes.castAt)
				})
				.from(votes)
				.where(scopeCondition(participantScopes, votes.organizationId, votes.participantId))
				.groupBy(votes.organizationId, votes.conversationId, votes.participantId),
			organizationDatabase
				.select({
					organizationId: conversationCardSubmissions.organizationId,
					conversationId: conversationCardSubmissions.conversationId,
					participantId: conversationCardSubmissions.participantId,
					participatedAt: max(conversationCardSubmissions.submittedAt)
				})
				.from(conversationCardSubmissions)
				.where(
					scopeCondition(
						participantScopes,
						conversationCardSubmissions.organizationId,
						conversationCardSubmissions.participantId
					)
				)
				.groupBy(
					conversationCardSubmissions.organizationId,
					conversationCardSubmissions.conversationId,
					conversationCardSubmissions.participantId
				),
			organizationDatabase
				.select({
					organizationId: statements.organizationId,
					conversationId: statements.conversationId,
					participantId: statements.participantId,
					participatedAt: max(statements.createdAt)
				})
				.from(statements)
				.where(
					scopeCondition(participantScopes, statements.organizationId, statements.participantId)
				)
				.groupBy(statements.organizationId, statements.conversationId, statements.participantId)
		]);

		const activity = latestActivity(
			[...voteActivity, ...cardActivity, ...statementActivity].flatMap((row) =>
				row.participantId && row.participatedAt
					? [{ ...row, participantId: row.participantId, participatedAt: row.participatedAt }]
					: []
			)
		);
		if (activity.length === 0) return [];

		const conversationRows = await organizationDatabase
			.select({
				id: conversations.id,
				organizationId: conversations.organizationId,
				title: conversations.title,
				slug: conversations.slug,
				status: conversations.status
			})
			.from(conversations)
			.where(
				and(
					inArray(conversations.status, ['open', 'closed']),
					or(
						...activity.map((item) =>
							and(
								eq(conversations.organizationId, item.organizationId),
								eq(conversations.id, item.conversationId)
							)
						)
					)
				)
			)
			.orderBy(desc(conversations.updatedAt));

		return shapeParticipantConversationHistory(memberships, conversationRows, activity, limit);
	}
});

export type ParticipantHistoryRepository = ReturnType<typeof createParticipantHistoryRepository>;
