import { ambassadorOverviewPath } from '$lib/ambassador-invitation';
import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const { organization } = await event.parent();
	const { authorization, repository, ambassadors } = createRequestOrganizationsContext(event);
	const shell = await ambassadors.getConversationShell(
		organization.id,
		event.params.conversationSlug
	);
	if (!shell) error(404, m.organization_admin_conversation_not_found());

	const [canReadAll, ambassadorSource] = await Promise.all([
		authorization.hasConversationPermission(organization.id, shell.id, {
			conversation: ['readAll']
		}),
		ambassadors.findActiveAssignmentSource(organization.id, shell.id)
	]);
	const isAmbassador = Boolean(ambassadorSource);
	if (!canReadAll && !isAmbassador) {
		error(403, m.organization_admin_conversation_not_found());
	}

	const ambassadorHref = ambassadorOverviewPath(organization.slug, shell.slug);
	const onAmbassadorPage = event.url.pathname === ambassadorHref;
	if (!canReadAll && isAmbassador && !onAmbassadorPage) {
		redirect(303, ambassadorHref);
	}

	const conversation = canReadAll
		? await repository.findConversationBySlug(organization.id, event.params.conversationSlug)
		: {
				...shell,
				authenticationRequired: false,
				participantStatementsEnabled: false,
				pendingStatementsVisible: false,
				coverImage: null,
				butterflyEnabled: false,
				votingButtons: null,
				initialVoteTarget: 0,
				statementCount: 0,
				pendingStatementCount: 0,
				rejectedStatementCount: 0,
				voteCount: 0,
				participantCount: 0,
				votingContent: {},
				reportContent: {}
			};
	if (!conversation) error(404, m.organization_admin_conversation_not_found());

	const [
		canUpdate,
		canPublish,
		canManageFlow,
		canModerate,
		canReadStatements,
		canCreateStatements,
		canReadReport,
		canEditReport,
		canManageAccess,
		canReadParticipantData,
		canManageAmbassadorAssignments
	] = await Promise.all([
		authorization.hasConversationPermission(organization.id, conversation.id, {
			conversation: ['update']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			conversation: ['publish']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			flow: ['manage']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			statement: ['moderate']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			statement: ['read']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			statement: ['create']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			report: ['read']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			report: ['edit']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			conversationAccess: ['manage']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			participantData: ['read']
		}),
		authorization.hasConversationPermission(organization.id, conversation.id, {
			ambassadorAssignment: ['manage']
		})
	]);

	return {
		conversation: {
			...conversation,
			createdAt: conversation.createdAt.toISOString(),
			updatedAt: conversation.updatedAt.toISOString()
		},
		conversationPermissions: {
			canUpdate,
			canPublish,
			canManageFlow,
			canModerate,
			canReadStatements,
			canCreateStatements,
			canReadReport,
			canEditReport,
			canManageAccess,
			canReadParticipantData,
			canManageAmbassadorAssignments,
			canReadAll,
			canViewAmbassadorOverview: isAmbassador
		},
		ambassadorSource
	};
};
