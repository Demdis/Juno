import { error, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';
import * as m from '$lib/paraglide/messages';
import { resolveStatementRejection } from '$lib/statement-rejection';
import { conversationLiveTopics } from '$lib/server/conversation-live';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';

export const statementModerationInput = z
	.object({
		organizationSlug: z.string().trim().min(1).max(100),
		conversationSlug: z.string().trim().min(1).max(100),
		statementId: z.string().trim().min(1).max(256),
		decision: z.enum(['published', 'rejected']),
		expectedStatus: z.enum(['draft', 'published']).default('draft'),
		rejectionType: z.string().max(100).default(''),
		rejectionComment: z.string().max(2000).default('')
	})
	.strict();

export async function moderateStatementForRequest(
	event: RequestEvent,
	input: z.infer<typeof statementModerationInput>
) {
	const { repository, authorization } = createRequestOrganizationsContext(event);
	const organization = await repository.findOrganizationBySlug(input.organizationSlug);
	if (!organization) error(404, m.organization_admin_settings_organization_not_found());
	const conversation = await repository.findConversationBySlug(
		organization.id,
		input.conversationSlug
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());
	await authorization.requireConversationPermission(organization.id, conversation.id, {
		statement: ['moderate']
	});
	const rejection =
		input.decision === 'rejected'
			? resolveStatementRejection(input.rejectionType, input.rejectionComment)
			: null;
	if (input.decision === 'rejected' && !rejection) {
		error(400, m.organization_admin_statement_rejection_required());
	}
	// The repository owns allowed transitions, concurrency guards and immutable history.
	const result = await repository.moderateStatement({
		organizationId: organization.id,
		conversationId: conversation.id,
		statementId: input.statementId,
		decision: input.decision,
		expectedStatus: input.expectedStatus,
		rejectionType: rejection?.type ?? null,
		rejectionComment: rejection?.value ?? null
	});
	if (!result) error(409, m.organization_admin_statement_reviewed_already());
	const { eligibility } = conversationLiveTopics(organization.id, conversation.id);
	event.locals.services.liveUpdates.invalidate(eligibility);
	event.locals.log.set({
		organization: { id: organization.id, slug: organization.slug },
		conversation: { id: conversation.id, operation: 'moderate-statement' },
		outcome: { statementId: result.id, decision: input.decision }
	});
	const statement = await repository.findStatementById(organization.id, conversation.id, result.id);
	if (!statement) error(404, m.organization_admin_statement_not_found());
	return {
		id: statement.id,
		status: statement.status,
		rejectionType: statement.rejectionType,
		rejectionComment: statement.rejectionComment,
		moderatedAt: statement.moderatedAt?.toISOString() ?? null
	};
}
