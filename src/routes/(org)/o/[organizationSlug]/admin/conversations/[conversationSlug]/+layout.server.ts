import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const { organization } = await event.parent();
	const { authorization, repository } = createRequestOrganizationsContext(event);
	const conversation = await repository.findConversationBySlug(
		organization.id,
		event.params.conversationSlug
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());

	const [
		canUpdate,
		canPublish,
		canManageFlow,
		canModerate,
		canReadStatements,
		canReadReport,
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
			report: ['read']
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
			canReadReport,
			canManageAccess,
			canReadParticipantData,
			canManageAmbassadorAssignments
		}
	};
};
