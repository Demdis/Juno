import { createConversationAggregateExport } from '$lib/conversation-report-export';
import { loadPublishedUnpersonalizedPublicReport } from '$lib/server/conversation-live';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import type { RequestEvent } from '@sveltejs/kit';

type AggregateExportRequest = Pick<RequestEvent, 'locals' | 'platform' | 'request' | 'url'>;

export async function loadAuthorizedConversationAggregateExport(
	event: AggregateExportRequest,
	locator: { organizationSlug: string; conversationSlug: string }
) {
	const { authorization, repository } = createRequestOrganizationsContext(event);
	const organization = await repository.findOrganizationBySlug(locator.organizationSlug);
	if (!organization) return null;
	const conversation = await repository.findConversationBySlug(
		organization.id,
		locator.conversationSlug
	);
	if (!conversation) return null;

	await authorization.requireConversationPermission(organization.id, conversation.id, {
		report: ['read']
	});

	const report = await loadPublishedUnpersonalizedPublicReport(
		event.platform!.env,
		organization.id,
		conversation.id
	);
	if (!report) return null;

	return createConversationAggregateExport({ organization, conversation, report });
}
