import {
	conversationLiveRoomKey,
	getConversationLiveHub,
	personalizeClusterMap,
	type StoredClusterMap
} from '$lib/server/conversation-live-hub';
import { organizationDbFromEnv } from '$lib/server/db/env';
import { createAnalysisResultRepository } from '$lib/server/repositories/analysis-results';
import type { ParticipantConversationRepository } from '$lib/server/repositories/participant-conversation';

export async function loadStoredClusterMap(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string
): Promise<StoredClusterMap | null> {
	return createAnalysisResultRepository(organizationDbFromEnv(env)).getPublishedClusterMap(
		organizationId,
		conversationId
	);
}

export async function loadPersonalizedClusterMap(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string,
	participantId: string
) {
	const stored = await loadStoredClusterMap(env, organizationId, conversationId);
	return stored ? personalizeClusterMap(stored, participantId) : null;
}

export async function hydrateConversationLiveRoom(
	env: App.RuntimeEnv,
	repository: ParticipantConversationRepository,
	organizationId: string,
	conversationId: string
) {
	const hub = getConversationLiveHub();
	const roomKey = conversationLiveRoomKey(organizationId, conversationId);
	const [count, map] = await Promise.all([
		repository.countActiveParticipants(organizationId, conversationId),
		loadStoredClusterMap(env, organizationId, conversationId)
	]);
	hub.publishLiveUsers(roomKey, count);
	if (map) hub.publishClusterMap(roomKey, map);
	return { hub, roomKey };
}

export async function publishConversationLiveUsers(
	repository: ParticipantConversationRepository,
	organizationId: string,
	conversationId: string
) {
	const count = await repository.countActiveParticipants(organizationId, conversationId);
	getConversationLiveHub().publishLiveUsers(
		conversationLiveRoomKey(organizationId, conversationId),
		count
	);
}

export async function publishConversationClusterMap(
	env: App.RuntimeEnv,
	organizationId: string,
	conversationId: string
) {
	const map = await loadStoredClusterMap(env, organizationId, conversationId);
	if (!map) return false;
	getConversationLiveHub().publishClusterMap(
		conversationLiveRoomKey(organizationId, conversationId),
		map
	);
	return true;
}
