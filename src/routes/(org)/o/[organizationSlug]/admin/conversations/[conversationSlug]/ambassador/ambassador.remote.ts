import * as m from '$lib/paraglide/messages';
import { command, getRequestEvent } from '$app/server';
import { conversationReportPath } from '$lib/conversation-report';
import { AmbassadorRepositoryError } from '$lib/server/repositories/ambassadors';
import { createRequestAmbassadorRepository } from '$lib/server/repositories/request-organizations';
import { error } from '@sveltejs/kit';
import { z } from 'zod';

const locatorSchema = z
	.object({
		organizationSlug: z.string().trim().min(1).max(100),
		conversationSlug: z.string().trim().min(1).max(100)
	})
	.strict();

/** Source, visibility and the one-report limit are server-owned; the locator selects nothing else. */
export const createOwnReport = command(locatorSchema, async (locator) => {
	try {
		const { organization, conversation, report } = await createRequestAmbassadorRepository(
			getRequestEvent()
		).createOwnReportBySlug(locator.organizationSlug, locator.conversationSlug);
		return { path: conversationReportPath(organization.slug, conversation.slug, report.locator) };
	} catch (cause) {
		if (cause instanceof AmbassadorRepositoryError) {
			error(cause.status, m.conversation_ambassador_overview_unavailable());
		}
		throw cause;
	}
});
