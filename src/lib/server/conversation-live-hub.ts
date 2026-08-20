import type {
	ConversationClusterMap,
	ConversationLiveEvent,
	ConversationLiveUsersEvent
} from '$lib/conversation-voting/contracts';

export type StoredClusterMapPoint = ConversationClusterMap['points'][number] & {
	participantId: string;
};

export type StoredClusterMap = Omit<ConversationClusterMap, 'points' | 'me'> & {
	points: StoredClusterMapPoint[];
};

type Listener = (event: ConversationLiveEvent) => void;

interface Room {
	liveUsers: ConversationLiveUsersEvent | null;
	clusterMap: StoredClusterMap | null;
	listeners: Set<{ participantId: string; listener: Listener }>;
}

const globalKey = Symbol.for('juno.conversation-live-hub');

export function conversationLiveRoomKey(organizationId: string, conversationId: string): string {
	return `${organizationId}:${conversationId}`;
}

export class ConversationLiveHub {
	#rooms = new Map<string, Room>();

	snapshot(roomKey: string): {
		liveUsers: ConversationLiveUsersEvent | null;
		clusterMap: StoredClusterMap | null;
	} {
		const room = this.#rooms.get(roomKey);
		return { liveUsers: room?.liveUsers ?? null, clusterMap: room?.clusterMap ?? null };
	}

	publishLiveUsers(
		roomKey: string,
		count: number,
		asOf = new Date().toISOString()
	): ConversationLiveUsersEvent {
		const event: ConversationLiveUsersEvent = { type: 'live-users', count, asOf };
		const room = this.#room(roomKey);
		room.liveUsers = event;
		this.#broadcast(room, () => event);
		return event;
	}

	publishClusterMap(roomKey: string, map: StoredClusterMap): void {
		const room = this.#room(roomKey);
		if (
			room.clusterMap &&
			room.clusterMap.voteVersion >= map.voteVersion &&
			room.clusterMap.resultId === map.resultId
		) {
			return;
		}
		room.clusterMap = map;
		this.#broadcast(room, (participantId) => ({
			type: 'cluster-map',
			...personalizeClusterMap(map, participantId)
		}));
	}

	subscribe(roomKey: string, participantId: string, listener: Listener): () => void {
		const room = this.#room(roomKey);
		const entry = { participantId, listener };
		room.listeners.add(entry);
		if (room.liveUsers) listener(room.liveUsers);
		if (room.clusterMap) {
			listener({ type: 'cluster-map', ...personalizeClusterMap(room.clusterMap, participantId) });
		}
		return () => {
			room.listeners.delete(entry);
			if (room.listeners.size === 0 && !room.liveUsers && !room.clusterMap) {
				this.#rooms.delete(roomKey);
			}
		};
	}

	reset(): void {
		this.#rooms.clear();
	}

	#room(roomKey: string): Room {
		const existing = this.#rooms.get(roomKey);
		if (existing) return existing;
		const created: Room = { liveUsers: null, clusterMap: null, listeners: new Set() };
		this.#rooms.set(roomKey, created);
		return created;
	}

	#broadcast(room: Room, eventFor: (participantId: string) => ConversationLiveEvent): void {
		for (const entry of room.listeners) {
			try {
				entry.listener(eventFor(entry.participantId));
			} catch {
				room.listeners.delete(entry);
			}
		}
	}
}

export function personalizeClusterMap(
	map: StoredClusterMap,
	participantId: string
): ConversationClusterMap {
	const meRow = map.points.find((point) => point.participantId === participantId) ?? null;
	return {
		resultId: map.resultId,
		voteVersion: map.voteVersion,
		generatedAt: map.generatedAt,
		clusters: map.clusters,
		points: map.points
			.filter((point) => point.participantId !== participantId)
			.map(({ x, y, clusterId }) => ({ x, y, clusterId })),
		me: meRow ? { x: meRow.x, y: meRow.y, clusterId: meRow.clusterId } : null
	};
}

export function getConversationLiveHub(): ConversationLiveHub {
	const holder = globalThis as typeof globalThis & { [globalKey]?: ConversationLiveHub };
	holder[globalKey] ??= new ConversationLiveHub();
	return holder[globalKey];
}
