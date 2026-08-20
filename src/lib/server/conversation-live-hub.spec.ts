import { describe, expect, it } from 'vitest';
import {
	ConversationLiveHub,
	personalizeClusterMap,
	type StoredClusterMap
} from './conversation-live-hub';

const stored: StoredClusterMap = {
	resultId: 'result_1',
	voteVersion: 12,
	generatedAt: '2026-08-20T10:00:00.000Z',
	clusters: [{ id: 'A', label: 'Group A', centerX: -0.4, centerY: 0.2 }],
	points: [
		{ participantId: 'participant_me', clusterId: 'A', x: -0.3, y: 0.1 },
		{ participantId: 'participant_other', clusterId: 'A', x: -0.5, y: 0.3 }
	]
};

describe('conversation live hub', () => {
	it('strips other participant ids and marks me', () => {
		const event = personalizeClusterMap(stored, 'participant_me');
		expect(event.me).toEqual({ clusterId: 'A', x: -0.3, y: 0.1 });
		expect(event.points).toEqual([{ clusterId: 'A', x: -0.5, y: 0.3 }]);
		expect(event.points.some((point) => 'participantId' in point)).toBe(false);
	});

	it('replays current events to a new subscriber', () => {
		const hub = new ConversationLiveHub();
		const received: string[] = [];
		hub.publishLiveUsers('org:conv', 4, '2026-08-20T10:00:00.000Z');
		hub.publishClusterMap('org:conv', stored);
		hub.subscribe('org:conv', 'participant_me', (event) => received.push(event.type));
		expect(received).toEqual(['live-users', 'cluster-map']);
	});

	it('fans live-user updates to current subscribers', () => {
		const hub = new ConversationLiveHub();
		const counts: number[] = [];
		const stop = hub.subscribe('org:conv', 'participant_me', (event) => {
			if (event.type === 'live-users') counts.push(event.count);
		});
		hub.publishLiveUsers('org:conv', 2, '2026-08-20T10:00:01.000Z');
		hub.publishLiveUsers('org:conv', 3, '2026-08-20T10:00:02.000Z');
		stop();
		hub.publishLiveUsers('org:conv', 9, '2026-08-20T10:00:03.000Z');
		expect(counts).toEqual([2, 3]);
	});
});
