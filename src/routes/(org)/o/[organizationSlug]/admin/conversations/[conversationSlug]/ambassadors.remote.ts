import { command, getRequestEvent, query } from '$app/server';
import { ambassadorInvitationPath } from '$lib/ambassador-invitation';
import {
	AMBASSADOR_SCOREBOARD_DEFAULT_HIGHLIGHTED,
	AMBASSADOR_SCOREBOARD_DESCRIPTION_MAX_LENGTH,
	AMBASSADOR_SCOREBOARD_MAX_HIGHLIGHTED,
	AMBASSADOR_SCOREBOARD_TITLE_MAX_LENGTH
} from '$lib/ambassador-scoreboard';
import { conversationContentLanguages } from '$lib/conversation-languages';
import * as m from '$lib/paraglide/messages';
import {
	AmbassadorRepositoryError,
	type AmbassadorRepository
} from '$lib/server/repositories/ambassadors';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import { z } from 'zod';

const conversationLocatorSchema = z
	.object({
		organizationSlug: z.string().trim().min(1).max(100),
		conversationSlug: z.string().trim().min(1).max(100)
	})
	.strict();

const serializeInvitation = (invitation: {
	id: string;
	status: 'active' | 'revoked';
	expiresAt: Date;
	revokedAt: Date | null;
	createdAt: Date;
	createdByMemberId: string;
	acceptanceCount?: number;
}) => ({
	id: invitation.id,
	status: invitation.status,
	expiresAt: invitation.expiresAt.toISOString(),
	revokedAt: invitation.revokedAt?.toISOString() ?? null,
	createdAt: invitation.createdAt.toISOString(),
	createdByMemberId: invitation.createdByMemberId,
	acceptanceCount: invitation.acceptanceCount ?? 0
});

const resolveManagedConversation = async (locator: z.infer<typeof conversationLocatorSchema>) => {
	const event = getRequestEvent();
	const context = createRequestOrganizationsContext(event);
	const organization = await context.repository.findOrganizationBySlug(locator.organizationSlug);
	if (!organization) error(404, m.organization_admin_organization_not_found());
	const conversation = await context.repository.findConversationBySlug(
		organization.id,
		locator.conversationSlug
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());
	return { event, context, organization, conversation };
};

const throwAmbassadorError = (cause: unknown): never => {
	if (cause instanceof AmbassadorRepositoryError) {
		error(cause.status, m.conversation_ambassador_update_error());
	}
	throw cause;
};

export const listAmbassadorInvitations = query(conversationLocatorSchema, async (locator) => {
	const { context, organization, conversation } = await resolveManagedConversation(locator);
	const invitations = await context.ambassadors.listInvitations(organization.id, conversation.id);
	return invitations.map(serializeInvitation);
});

export const createAmbassadorInvitation = command(conversationLocatorSchema, async (locator) => {
	const { event, context, organization, conversation } = await resolveManagedConversation(locator);
	try {
		const created = await context.ambassadors.createInvitation(organization.id, conversation.id);
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			conversation: { id: conversation.id, operation: 'create-ambassador-invitation' },
			outcome: { invitationId: created.invitation.id }
		});
		return {
			invitation: serializeInvitation(created.invitation),
			url: ambassadorInvitationPath(organization.slug, conversation.slug, created.token)
		};
	} catch (cause) {
		throwAmbassadorError(cause);
	}
});

export const listAmbassadorAssignments = query(conversationLocatorSchema, async (locator) => {
	const { context, organization, conversation } = await resolveManagedConversation(locator);
	const assignments = await context.ambassadors.listAssignments(organization.id, conversation.id);
	return assignments.map((assignment) => ({
		...assignment,
		acceptedAt: assignment.acceptedAt.toISOString(),
		revokedAt: assignment.revokedAt?.toISOString() ?? null
	}));
});

export const revokeAmbassadorAssignment = command(
	conversationLocatorSchema.extend({ assignmentId: z.string().trim().min(1).max(256) }),
	async ({ assignmentId, ...locator }) => {
		const { event, context, organization, conversation } =
			await resolveManagedConversation(locator);
		try {
			const assignment = await context.ambassadors.revokeAssignment(
				organization.id,
				conversation.id,
				assignmentId
			);
			event.locals.log.set({
				organization: { id: organization.id, slug: organization.slug },
				conversation: { id: conversation.id, operation: 'revoke-ambassador-assignment' },
				outcome: { assignmentId, memberId: assignment.memberId }
			});
			return {
				id: assignment.id,
				status: assignment.status,
				memberId: assignment.memberId,
				sourceId: assignment.sourceId
			};
		} catch (cause) {
			throwAmbassadorError(cause);
		}
	}
);

export const revokeAmbassadorInvitation = command(
	conversationLocatorSchema.extend({ invitationId: z.string().trim().min(1).max(256) }),
	async ({ invitationId, ...locator }) => {
		const { event, context, organization, conversation } =
			await resolveManagedConversation(locator);
		try {
			const invitation = await context.ambassadors.revokeInvitation(
				organization.id,
				conversation.id,
				invitationId
			);
			event.locals.log.set({
				organization: { id: organization.id, slug: organization.slug },
				conversation: { id: conversation.id, operation: 'revoke-ambassador-invitation' },
				outcome: { invitationId }
			});
			return serializeInvitation(invitation);
		} catch (cause) {
			throwAmbassadorError(cause);
		}
	}
);

const serializeScoreboard = (
	result: Awaited<ReturnType<AmbassadorRepository['getScoreboard']>>,
	conversation: { defaultLanguage: string; additionalLanguages: string[] }
) => ({
	created: result.scoreboard !== null,
	highlightedCount:
		result.scoreboard?.highlightedCount ?? AMBASSADOR_SCOREBOARD_DEFAULT_HIGHLIGHTED,
	content: result.scoreboard?.content ?? {},
	languages: conversationContentLanguages(conversation),
	ranking: result.ranking.map(({ name, votes }) => ({ name, votes }))
});

export const getAmbassadorScoreboard = query(conversationLocatorSchema, async (locator) => {
	const { context, organization, conversation } = await resolveManagedConversation(locator);
	try {
		const result = await context.ambassadors.getScoreboard(organization.id, conversation.id);
		return serializeScoreboard(result, conversation);
	} catch (cause) {
		return throwAmbassadorError(cause);
	}
});

const scoreboardTextSchema = z
	.object({
		title: z.string().max(AMBASSADOR_SCOREBOARD_TITLE_MAX_LENGTH),
		descriptionMarkdown: z.string().max(AMBASSADOR_SCOREBOARD_DESCRIPTION_MAX_LENGTH)
	})
	.strict();

export const saveAmbassadorScoreboard = command(
	conversationLocatorSchema.extend({
		highlightedCount: z.number().int().min(0).max(AMBASSADOR_SCOREBOARD_MAX_HIGHLIGHTED),
		content: z.record(z.string().max(35), scoreboardTextSchema)
	}),
	async ({ highlightedCount, content, ...locator }) => {
		const { event, context, organization, conversation } =
			await resolveManagedConversation(locator);
		try {
			const saved = await context.ambassadors.saveScoreboard(organization.id, conversation.id, {
				highlightedCount,
				content,
				// Content outside the conversation's languages is dropped, not trusted from the browser.
				languages: conversationContentLanguages(conversation)
			});
			event.locals.log.set({
				organization: { id: organization.id, slug: organization.slug },
				conversation: { id: conversation.id, operation: 'save-ambassador-scoreboard' },
				outcome: { scoreboardId: saved.id, created: saved.created }
			});
			const result = await context.ambassadors.getScoreboard(organization.id, conversation.id);
			return serializeScoreboard(result, conversation);
		} catch (cause) {
			return throwAmbassadorError(cause);
		}
	}
);
