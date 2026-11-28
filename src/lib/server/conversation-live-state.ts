import type {
	ConversationClusterMap,
	ConversationClusterStatementResults,
	ConversationLiveSnapshot,
	ParticipantClusterResult
} from '$lib/conversation-voting/contracts';
import { conversationLiveSnapshotSchema } from '$lib/conversation-voting/schemas';
import type {
	ConversationClusterStateUpdate,
	ParticipantConversationRepository,
	ResolvedParticipantConversation
} from '$lib/server/repositories/participant-conversation';

const processingCacheSeconds = 2 * 60;
const settledCacheSeconds = 15 * 60;
const cacheOrigin = 'https://conversation-state.internal';
type CloudflareCache = App.Platform['caches']['default'];
type CloudflareCacheResponse = Parameters<CloudflareCache['put']>[1];

type ClusterState = Awaited<ReturnType<ParticipantConversationRepository['getClusterState']>>;
type CachedClusterState = null | {
	status: NonNullable<ClusterState>['status'];
	revision: number;
	targetVoteVersion: number | null;
	publishedVoteVersion: number | null;
	startedAt: string | null;
	completedAt: string | null;
	errorMessage: string | null;
	updatedAt: string;
};

const clusterCacheKey = (organizationId: string, conversationId: string) => {
	const url = new URL('/cluster-state', cacheOrigin);
	url.searchParams.set('organization', organizationId);
	url.searchParams.set('conversation', conversationId);
	return url.toString();
};

const serializeClusterState = (state: ClusterState): CachedClusterState =>
	state
		? {
				...state,
				startedAt: state.startedAt?.toISOString() ?? null,
				completedAt: state.completedAt?.toISOString() ?? null,
				updatedAt: state.updatedAt.toISOString()
			}
		: null;

async function getCachedClusterState(
	cache: CloudflareCache,
	repository: ParticipantConversationRepository,
	conversation: ResolvedParticipantConversation,
	allowDatabase = true
): Promise<CachedClusterState> {
	const cacheKey = clusterCacheKey(conversation.organizationId, conversation.id);
	try {
		const cached = await cache.match(cacheKey);
		if (cached) return (await cached.json()) as CachedClusterState;
	} catch {
		// The database remains authoritative when the regional cache is unavailable.
	}

	if (!allowDatabase) return null;

	const state = serializeClusterState(
		await repository.getClusterState(conversation.organizationId, conversation.id)
	);
	const maxAge = state?.status === 'processing' ? processingCacheSeconds : settledCacheSeconds;
	try {
		await cache.put(
			cacheKey,
			Response.json(state, {
				headers: { 'cache-control': `public, max-age=${maxAge}` }
			}) as unknown as CloudflareCacheResponse
		);
	} catch {
		// A cache write failure must not block voting or live-state reads.
	}
	return state;
}

/** Call immediately after a clustering-state write so readers do not wait for the cache TTL. */
export async function invalidateConversationClusterStateCache(
	cache: CloudflareCache,
	organizationId: string,
	conversationId: string
) {
	try {
		return await cache.delete(clusterCacheKey(organizationId, conversationId));
	} catch {
		return false;
	}
}

export async function updateConversationClusterState(
	cache: CloudflareCache,
	repository: ParticipantConversationRepository,
	organizationId: string,
	conversationId: string,
	update: ConversationClusterStateUpdate
) {
	const state = await repository.updateClusterState(organizationId, conversationId, update);
	await invalidateConversationClusterStateCache(cache, organizationId, conversationId);
	return state;
}

function processingResult(state: NonNullable<CachedClusterState>): ParticipantClusterResult {
	return {
		status: 'processing',
		requestedVoteVersion: state.targetVoteVersion ?? undefined
	};
}

const activeCountTtlMs = 1_000;
const activeCounts = new Map<string, { expiresAt: number; count: Promise<number> }>();

/** Every live subscriber refreshes together; share one count query per conversation per second. */
export function countActiveParticipantsShared(
	repository: ParticipantConversationRepository,
	organizationId: string,
	conversationId: string
): Promise<number> {
	const key = `${organizationId}:${conversationId}`;
	const now = Date.now();
	const cached = activeCounts.get(key);
	if (cached && cached.expiresAt > now) return cached.count;
	const count = repository.countActiveParticipants(organizationId, conversationId);
	activeCounts.set(key, { expiresAt: now + activeCountTtlMs, count });
	count.catch(() => activeCounts.delete(key));
	return count;
}

export async function getConversationLiveSnapshot(
	cache: CloudflareCache,
	repository: ParticipantConversationRepository,
	conversation: ResolvedParticipantConversation,
	participantId: string,
	options?: {
		allowDatabase?: boolean;
		clusterMap?: ConversationClusterMap | null;
		clusterStatementResults?: ConversationClusterStatementResults | null;
	}
): Promise<ConversationLiveSnapshot> {
	const allowDatabase = options?.allowDatabase !== false;
	const [clusterState, activeParticipantCount] = await Promise.all([
		getCachedClusterState(cache, repository, conversation, allowDatabase),
		allowDatabase
			? countActiveParticipantsShared(repository, conversation.organizationId, conversation.id)
			: Promise.resolve(0)
	]);

	let clusterResult: ParticipantClusterResult;
	if (!clusterState || clusterState.status === 'unavailable') {
		clusterResult = { status: 'unavailable' };
	} else if (clusterState.status === 'processing') {
		clusterResult = processingResult(clusterState);
	} else if (clusterState.status === 'failed') {
		clusterResult = {
			status: 'failed',
			message: clusterState.errorMessage ?? 'Conversation processing did not complete.'
		};
	} else {
		const assignment = await repository.getParticipantClusterAssignment(
			conversation.organizationId,
			conversation.id,
			participantId
		);
		clusterResult = assignment
			? {
					status: 'ready',
					voteVersion: assignment.voteVersion,
					generatedAt: assignment.generatedAt.toISOString(),
					cluster: {
						id: assignment.clusterId,
						label: assignment.clusterLabel,
						summary: assignment.clusterSummary ?? undefined,
						participantCount: assignment.participantCount ?? undefined
					}
				}
			: { status: 'unavailable' };
	}

	const publishedMe = options?.clusterMap?.me;
	if (publishedMe) {
		const publishedCluster = options.clusterMap?.clusters.find(
			(cluster) => cluster.id === publishedMe.clusterId
		);
		clusterResult = {
			status: 'ready',
			voteVersion: options.clusterMap?.voteVersion ?? 0,
			generatedAt: options.clusterMap?.generatedAt ?? new Date().toISOString(),
			cluster: {
				id: publishedMe.clusterId,
				label: publishedCluster?.label ?? publishedMe.clusterId
			}
		};
	}

	return conversationLiveSnapshotSchema.parse({
		revision: clusterState?.revision ?? 0,
		asOf: new Date().toISOString(),
		clusterResult,
		activeParticipantCount,
		clusterMap: options?.clusterMap ?? null,
		clusterStatementResults: options?.clusterStatementResults ?? null
	});
}
