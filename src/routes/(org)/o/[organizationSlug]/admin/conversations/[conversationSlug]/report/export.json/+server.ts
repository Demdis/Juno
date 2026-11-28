import {
	conversationAggregateExportFilename,
	serializeConversationAggregateExportJson
} from '$lib/conversation-report-export';
import { loadAuthorizedConversationAggregateExport } from '$lib/server/conversation-aggregate-export';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	const data = await loadAuthorizedConversationAggregateExport(event, {
		organizationSlug: event.params.organizationSlug,
		conversationSlug: event.params.conversationSlug
	});
	if (!data) return new Response(null, { status: 404 });

	return new Response(serializeConversationAggregateExportJson(data), {
		headers: {
			'cache-control': 'private, no-store',
			'content-disposition': `attachment; filename="${conversationAggregateExportFilename(data.conversation.slug, 'json')}"`,
			'content-type': 'application/json; charset=utf-8',
			'x-content-type-options': 'nosniff'
		}
	});
};
