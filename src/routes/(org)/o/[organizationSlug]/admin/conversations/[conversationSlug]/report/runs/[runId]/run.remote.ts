import { query, getRequestEvent } from '$app/server';
import * as m from '$lib/paraglide/messages';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import { z } from 'zod';

const runLocatorSchema = z
	.object({
		organizationSlug: z.string().trim().min(1).max(100),
		conversationSlug: z.string().trim().min(1).max(100),
		runId: z.uuid()
	})
	.strict();

export const getExploratoryAnalysisRunState = query(runLocatorSchema, async (locator) => {
	const event = getRequestEvent();
	const { repository, exploratoryAnalyses } = createRequestOrganizationsContext(event);
	const organization = await repository.findOrganizationBySlug(locator.organizationSlug);
	if (!organization) error(404, m.organization_admin_organization_not_found());
	const conversation = await repository.findConversationBySlug(
		organization.id,
		locator.conversationSlug
	);
	if (!conversation) error(404, m.organization_admin_conversation_not_found());
	const run = await exploratoryAnalyses.getRun(organization.id, conversation.id, locator.runId);
	if (!run) error(404, m.conversation_admin_explore_not_found());

	return {
		status: run.status,
		errorCode: run.errorCode,
		completedAt: run.completedAt?.toISOString() ?? null
	};
});
