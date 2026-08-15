import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import {
	conversationLiveMessageSchema,
	conversationLiveSnapshotSchema
} from '../../src/lib/conversation-voting/schemas';

const conversationUrl = 'https://conversation-live.test/conversations/org-1/conversation-1';

async function getSnapshot() {
	const response = await SELF.fetch(`${conversationUrl}/snapshot`);
	expect(response.status).toBe(200);
	return conversationLiveSnapshotSchema.parse(await response.json());
}

function nextMessage(socket: WebSocket): Promise<MessageEvent> {
	return new Promise((resolve, reject) => {
		socket.addEventListener('message', resolve, { once: true });
		socket.addEventListener('error', () => reject(new Error('WebSocket failed')), { once: true });
	});
}

describe('conversation live coordinator', () => {
	it('returns a fresh mock active-participant projection for each snapshot request', async () => {
		const first = await getSnapshot();
		const second = await getSnapshot();

		expect(first.clusterResult).toBeNull();
		expect(second.clusterResult).toBeNull();
		expect(second.revision).toBeGreaterThan(first.revision);
		expect(first.activeParticipantCount).toBeGreaterThanOrEqual(0);
		expect(first.activeParticipantCount).toBeLessThanOrEqual(100);
		expect(second.activeParticipantCount).toBeGreaterThanOrEqual(0);
		expect(second.activeParticipantCount).toBeLessThanOrEqual(100);
	});

	it('publishes only newer clustering results', async () => {
		const result = {
			status: 'ready' as const,
			voteVersion: 12,
			generatedAt: '2026-08-15T10:00:00.000Z',
			cluster: { id: 'cluster-a', label: 'Cluster A' }
		};
		const published = await SELF.fetch(`${conversationUrl}/cluster-result`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(result)
		});
		const snapshot = conversationLiveSnapshotSchema.parse(await published.json());

		expect(published.status).toBe(200);
		expect(snapshot.clusterResult).toEqual(result);
		expect(snapshot.revision).toBeGreaterThan(0);

		const stale = await SELF.fetch(`${conversationUrl}/cluster-result`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(result)
		});
		expect(stale.status).toBe(409);
	});

	it('sends the snapshot and subsequent updates over a hibernating WebSocket', async () => {
		const response = await SELF.fetch(`${conversationUrl}/connect`, {
			headers: { upgrade: 'websocket' }
		});
		const socket = response.webSocket;
		expect(response.status).toBe(101);
		expect(socket).not.toBeNull();
		if (!socket) throw new Error('Expected a WebSocket response');

		const initialMessage = nextMessage(socket);
		socket.accept();
		const initial = conversationLiveMessageSchema.parse(
			JSON.parse(String((await initialMessage).data))
		);
		expect(initial.type).toBe('snapshot');

		const updateMessage = nextMessage(socket);
		const refresh = await SELF.fetch(`${conversationUrl}/randomize-active-participants`, {
			method: 'POST'
		});
		expect(refresh.status).toBe(200);
		const updated = conversationLiveMessageSchema.parse(
			JSON.parse(String((await updateMessage).data))
		);
		expect(updated.snapshot.revision).toBeGreaterThan(initial.snapshot.revision);

		socket.close(1000, 'Test complete');
	});
});
