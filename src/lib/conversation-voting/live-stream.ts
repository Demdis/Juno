import { conversationLiveEventSchema } from './schemas';
import type { ConversationLiveEvent } from './contracts';

export function subscribeConversationLive(
	url: string,
	onEvent: (event: ConversationLiveEvent) => void
): () => void {
	let source: EventSource | null = null;
	let retry: number | undefined;
	let closed = false;

	const handleEvent = (raw: MessageEvent<string>) => {
		try {
			const parsed = conversationLiveEventSchema.safeParse(JSON.parse(raw.data) as unknown);
			if (parsed.success) onEvent(parsed.data);
		} catch {
			// Ignore malformed frames; the next event or reconnect recovers.
		}
	};

	const disconnect = () => {
		if (retry !== undefined) window.clearTimeout(retry);
		retry = undefined;
		source?.close();
		source = null;
	};

	const connect = () => {
		if (closed || document.visibilityState !== 'visible') return;
		disconnect();
		source = new EventSource(url);
		source.addEventListener('live-users', handleEvent);
		source.addEventListener('cluster-map', handleEvent);
		source.onerror = () => {
			disconnect();
			if (!closed && document.visibilityState === 'visible') {
				retry = window.setTimeout(connect, 2_000);
			}
		};
	};

	const onVisibility = () => {
		if (document.visibilityState === 'visible') connect();
		else disconnect();
	};

	document.addEventListener('visibilitychange', onVisibility);
	connect();

	return () => {
		closed = true;
		document.removeEventListener('visibilitychange', onVisibility);
		disconnect();
	};
}
