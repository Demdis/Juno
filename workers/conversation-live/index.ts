import { DurableObject } from 'cloudflare:workers';
import {
	conversationLiveSnapshotSchema,
	participantClusterResultSchema
} from '../../src/lib/conversation-voting/schemas';
import type {
	ConversationLiveMessage,
	ConversationLiveSnapshot
} from '../../src/lib/conversation-voting/contracts';

interface Env {
	CONVERSATION_LIVE: DurableObjectNamespace<ConversationLiveCoordinator>;
}

const snapshotStorageKey = 'snapshot';
const coordinatorOrigin = 'https://conversation-live.internal';

function randomParticipantCount(): number {
	const random = new Uint32Array(1);
	crypto.getRandomValues(random);
	return random[0] % 101;
}

function initialSnapshot(): ConversationLiveSnapshot {
	return {
		revision: 0,
		asOf: new Date().toISOString(),
		clusterResult: null,
		activeParticipantCount: randomParticipantCount(),
		clusterMap: null,
		clusterStatementResults: null
	};
}

function json(data: unknown, init?: ResponseInit): Response {
	return Response.json(data, {
		...init,
		headers: { 'cache-control': 'no-store', ...init?.headers }
	});
}

export class ConversationLiveCoordinator extends DurableObject<Env> {
	private ready: Promise<ConversationLiveSnapshot>;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		this.ready = ctx.blockConcurrencyWhile(async () => {
			const stored = await ctx.storage.get<ConversationLiveSnapshot>(snapshotStorageKey);
			if (stored) {
				return conversationLiveSnapshotSchema.parse({
					...stored,
					clusterStatementResults: stored.clusterStatementResults ?? null
				});
			}

			const snapshot = initialSnapshot();
			await ctx.storage.put(snapshotStorageKey, snapshot);
			return snapshot;
		});
	}

	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);

		if (request.method === 'GET' && url.pathname === '/snapshot') {
			return json(await this.randomizedSnapshot());
		}

		if (request.method === 'GET' && url.pathname === '/connect') {
			return this.connect(request);
		}

		if (request.method === 'POST' && url.pathname === '/cluster-result') {
			return this.publishClusterResult(request);
		}

		if (request.method === 'POST' && url.pathname === '/randomize-active-participants') {
			const snapshot = await this.ctx.blockConcurrencyWhile(() =>
				this.updateSnapshot({ activeParticipantCount: randomParticipantCount() })
			);
			return json(snapshot);
		}

		return json({ message: 'Not found' }, { status: 404 });
	}

	async webSocketMessage(socket: WebSocket, message: ArrayBuffer | string): Promise<void> {
		if (message !== 'snapshot') return;
		socket.send(this.serialize(await this.currentSnapshot()));
	}

	private async currentSnapshot(): Promise<ConversationLiveSnapshot> {
		return this.ready;
	}

	private async connect(request: Request): Promise<Response> {
		if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
			return json({ message: 'Expected a WebSocket upgrade' }, { status: 426 });
		}

		const snapshot = await this.randomizedSnapshot();
		const pair = new WebSocketPair();
		const [client, server] = Object.values(pair);
		this.ctx.acceptWebSocket(server);
		server.send(this.serialize(snapshot));

		return new Response(null, { status: 101, webSocket: client });
	}

	private async publishClusterResult(request: Request): Promise<Response> {
		let input: unknown;
		try {
			input = await request.json();
		} catch {
			return json({ message: 'Expected a JSON cluster result' }, { status: 400 });
		}

		const parsed = participantClusterResultSchema.safeParse(input);
		if (!parsed.success || parsed.data.status !== 'ready') {
			return json({ message: 'Expected a ready cluster result' }, { status: 400 });
		}

		return this.ctx.blockConcurrencyWhile(async () => {
			const current = await this.currentSnapshot();
			if (
				current.clusterResult?.status === 'ready' &&
				parsed.data.voteVersion <= current.clusterResult.voteVersion
			) {
				return json(
					{ message: 'Cluster result is not newer than the published result', snapshot: current },
					{ status: 409 }
				);
			}

			return json(await this.updateSnapshot({ clusterResult: parsed.data }));
		});
	}

	private randomizedSnapshot(): Promise<ConversationLiveSnapshot> {
		return this.ctx.blockConcurrencyWhile(() =>
			this.updateSnapshot({ activeParticipantCount: randomParticipantCount() })
		);
	}

	private async updateSnapshot(
		changes: Partial<Pick<ConversationLiveSnapshot, 'activeParticipantCount' | 'clusterResult'>>
	): Promise<ConversationLiveSnapshot> {
		const current = await this.currentSnapshot();
		const snapshot = conversationLiveSnapshotSchema.parse({
			...current,
			...changes,
			revision: current.revision + 1,
			asOf: new Date().toISOString()
		});

		await this.ctx.storage.put(snapshotStorageKey, snapshot);
		this.ready = Promise.resolve(snapshot);
		this.broadcast(snapshot);
		return snapshot;
	}

	private broadcast(snapshot: ConversationLiveSnapshot): void {
		const message = this.serialize(snapshot);
		for (const socket of this.ctx.getWebSockets()) {
			try {
				socket.send(message);
			} catch {
				socket.close(1011, 'Live update could not be delivered');
			}
		}
	}

	private serialize(snapshot: ConversationLiveSnapshot): string {
		return JSON.stringify({ type: 'snapshot', snapshot } satisfies ConversationLiveMessage);
	}
}

interface ConversationRoute {
	organizationId: string;
	conversationId: string;
	operation: 'snapshot' | 'connect' | 'cluster-result' | 'randomize-active-participants';
}

function parseConversationRoute(pathname: string): ConversationRoute | null {
	const match = pathname.match(
		/^\/conversations\/([^/]+)\/([^/]+)\/(snapshot|connect|cluster-result|randomize-active-participants)$/
	);
	if (!match) return null;

	let organizationId: string;
	let conversationId: string;
	try {
		organizationId = decodeURIComponent(match[1]);
		conversationId = decodeURIComponent(match[2]);
	} catch {
		return null;
	}
	if (
		!organizationId ||
		!conversationId ||
		organizationId.length > 256 ||
		conversationId.length > 256
	) {
		return null;
	}

	return {
		organizationId,
		conversationId,
		operation: match[3] as ConversationRoute['operation']
	};
}

export default {
	async fetch(request, env): Promise<Response> {
		const route = parseConversationRoute(new URL(request.url).pathname);
		if (!route) return json({ message: 'Not found' }, { status: 404 });

		const expectedMethod =
			route.operation === 'snapshot' || route.operation === 'connect' ? 'GET' : 'POST';
		if (request.method !== expectedMethod) {
			return json(
				{ message: 'Method not allowed' },
				{ status: 405, headers: { allow: expectedMethod } }
			);
		}

		const objectName = JSON.stringify([route.organizationId, route.conversationId]);
		const stub = env.CONVERSATION_LIVE.getByName(objectName);
		return stub.fetch(
			new Request(`${coordinatorOrigin}/${route.operation}`, {
				method: request.method,
				headers: request.headers,
				body: request.body
			})
		);
	}
} satisfies ExportedHandler<Env>;
