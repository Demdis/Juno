import { conversationLiveEventSchema } from '$lib/conversation-voting/schemas';
import { hydrateConversationLiveRoom } from '$lib/server/conversation-live';
import { resolveConversationParticipation } from '$lib/server/conversation-participation';
import type { RequestHandler } from './$types';

const encoder = new TextEncoder();
const keepaliveMs = 15_000;

function sseEvent(type: string, data?: unknown): Uint8Array {
	if (data === undefined) return encoder.encode(`: ${type}\n\n`);
	return encoder.encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
}

export const GET: RequestHandler = async (event) => {
	const participation = await resolveConversationParticipation(event, {
		organizationSlug: event.params.organizationSlug,
		conversationSlug: event.params.conversationSlug
	});
	const { hub, roomKey } = await hydrateConversationLiveRoom(
		event.platform!.env,
		participation.repository,
		participation.conversation.organizationId,
		participation.conversation.id
	);

	event.locals.log.set({
		conversation: { id: participation.conversation.id, operation: 'live-sse' }
	});

	let closed = false;
	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			const send = (payload: unknown) => {
				if (closed) return;
				const parsed = conversationLiveEventSchema.safeParse(payload);
				if (!parsed.success) return;
				controller.enqueue(sseEvent(parsed.data.type, parsed.data));
			};
			const unsubscribe = hub.subscribe(roomKey, participation.participantId, send);
			const ping = setInterval(() => {
				if (closed) return;
				try {
					controller.enqueue(sseEvent('keepalive'));
				} catch {
					closed = true;
					clearInterval(ping);
					unsubscribe();
				}
			}, keepaliveMs);
			const close = () => {
				if (closed) return;
				closed = true;
				clearInterval(ping);
				unsubscribe();
				try {
					controller.close();
				} catch {
					// already closed
				}
			};
			event.request.signal.addEventListener('abort', close, { once: true });
		}
	});

	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream; charset=utf-8',
			'cache-control': 'no-cache, no-transform',
			connection: 'keep-alive',
			'x-accel-buffering': 'no'
		}
	});
};
