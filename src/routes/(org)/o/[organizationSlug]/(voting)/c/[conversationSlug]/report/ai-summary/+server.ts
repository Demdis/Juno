import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { createTextStreamResponse, type TextStreamPart, type ToolSet } from 'ai';
import {
	createConversationAiSummaryModel,
	streamConversationAiSummary
} from '$lib/server/conversation-ai-summary';
import { loadPublishedPublicReport } from '$lib/server/conversation-live';
import { resolveConversationParticipation } from '$lib/server/conversation-participation';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { error, type RequestHandler } from '@sveltejs/kit';

const toTextStreamWithErrors = <TOOLS extends ToolSet>(
	stream: ReadableStream<TextStreamPart<TOOLS>>
) =>
	stream.pipeThrough(
		new TransformStream<TextStreamPart<TOOLS>, string>({
			transform(part, controller) {
				if (part.type === 'text-delta' && part.text) controller.enqueue(part.text);
				if (part.type === 'error') {
					const message = part.error instanceof Error ? part.error.message : String(part.error);
					controller.error(new Error(message));
				}
			}
		})
	);

export const GET: RequestHandler = async (event) => {
	const participation = await resolveConversationParticipation(event, {
		organizationSlug: event.params.organizationSlug!,
		conversationSlug: event.params.conversationSlug!
	});
	if (participation.conversation.accessMode === 'private') error(404, 'Report not found.');

	const { authorization } = createRequestOrganizationsContext(event);
	await authorization.requireConversationPermission(
		participation.conversation.organizationId,
		participation.conversation.id,
		{ statement: ['moderate'] }
	);

	const report = await loadPublishedPublicReport(
		event.platform!.env,
		participation.conversation.organizationId,
		participation.conversation.id,
		participation.participantId
	);
	if (!report) error(404, 'Published report not found.');

	const configuredLanguages = [
		participation.conversation.defaultLanguage,
		...participation.conversation.additionalLanguages
	];
	const requestedLanguage = event.url.searchParams.get('language');
	const language =
		requestedLanguage && configuredLanguages.includes(requestedLanguage)
			? requestedLanguage
			: participation.conversation.defaultLanguage;
	const model = createConversationAiSummaryModel(
		dev
			? {
					provider: 'openrouter',
					apiKey: event.platform?.env.OPENROUTER_API_KEY ?? env.OPENROUTER_API_KEY
				}
			: {
					provider: 'google-ai-studio',
					apiKey:
						event.platform?.env.GOOGLE_GENERATIVE_AI_API_KEY ?? env.GOOGLE_GENERATIVE_AI_API_KEY
				}
	);
	let result;
	try {
		result = streamConversationAiSummary({
			model,
			title: participation.conversation.title,
			languages: configuredLanguages,
			language,
			report,
			// OpenRouter reserves the default 65k max tokens against remaining credit.
			maxOutputTokens: dev ? 8_192 : undefined,
			onError({ error: cause }) {
				const message = cause instanceof Error ? cause.message : String(cause);
				event.locals.log.set({ outcome: { aiSummary: 'stream-failed', error: message } });
			}
		});
	} catch (cause) {
		const message = cause instanceof Error ? cause.message : 'Failed to start AI summary.';
		event.locals.log.set({ outcome: { aiSummary: 'start-failed', error: message } });
		error(500, message);
	}

	return createTextStreamResponse({
		stream: toTextStreamWithErrors(result.stream),
		headers: {
			'cache-control': 'no-store',
			'x-content-type-options': 'nosniff'
		}
	});
};
