import * as m from '$lib/paraglide/messages';
import { command, getRequestEvent, query } from '$app/server';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import { z } from 'zod';

const conversationLocatorSchema = z
	.object({
		organizationSlug: z.string().trim().min(1).max(100),
		conversationSlug: z.string().trim().min(1).max(100)
	})
	.strict();

const resolveConversation = async (locator: z.infer<typeof conversationLocatorSchema>) => {
	const event = getRequestEvent();
	const repository = createRequestOrganizationsRepository(event);
	const organization = await repository.findOrganizationBySlug(locator.organizationSlug);
	if (!organization) error(404, m.organization_admin_organization_not_found());
	const conversation = await repository.findConversationBySlug(
		organization.id,
		locator.conversationSlug
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());
	return { event, repository, organization, conversation };
};

export const getConversationAccess = query(conversationLocatorSchema, async (locator) => {
	const { repository, organization, conversation } = await resolveConversation(locator);
	const grants = await repository.listConversationAccessGrants(organization.id, conversation.id);
	return grants.map((grant) => ({ ...grant, grantedAt: grant.grantedAt.toISOString() }));
});

export const searchConversationAccessCandidates = query(
	conversationLocatorSchema.extend({ search: z.string().trim().min(1).max(200) }),
	async ({ search, ...locator }) => {
		const { repository, organization, conversation } = await resolveConversation(locator);
		return repository.searchConversationAccessCandidates({
			organizationId: organization.id,
			conversationId: conversation.id,
			search
		});
	}
);

export const setConversationAccess = command(
	conversationLocatorSchema.extend({
		memberId: z.string().trim().min(1).max(256),
		accessLevel: z.enum(['viewer', 'moderator'])
	}),
	async ({ memberId, accessLevel, ...locator }) => {
		const { event, repository, organization, conversation } = await resolveConversation(locator);
		const result = await repository.setConversationAccess({
			organizationId: organization.id,
			conversationId: conversation.id,
			memberId,
			accessLevel
		});
		if (result.status === 'member-not-found')
			error(404, m.organization_admin_access_participant_not_found());
		if (result.status === 'member-ineligible') {
			error(400, m.organization_admin_access_participant_ineligible());
		}
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			conversation: { id: conversation.id, operation: 'set-access' },
			outcome: { memberId, accessLevel, status: result.status }
		});
		return result;
	}
);

export const revokeConversationAccess = command(
	conversationLocatorSchema.extend({ memberId: z.string().trim().min(1).max(256) }),
	async ({ memberId, ...locator }) => {
		const { event, repository, organization, conversation } = await resolveConversation(locator);
		const result = await repository.revokeConversationAccess({
			organizationId: organization.id,
			conversationId: conversation.id,
			memberId
		});
		if (result.status === 'not-found') error(404, m.organization_admin_access_grant_not_found());
		event.locals.log.set({
			organization: { id: organization.id, slug: organization.slug },
			conversation: { id: conversation.id, operation: 'revoke-access' },
			outcome: { memberId }
		});
		return result;
	}
);
