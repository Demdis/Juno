import type { ConversationLiveSnapshot, ConversationVotingState } from './contracts';

export function applyConversationLiveSnapshot(
	state: ConversationVotingState,
	snapshot: ConversationLiveSnapshot
): ConversationVotingState {
	const clusterResult = snapshot.clusterResult ?? { status: 'unavailable' as const };
	if (state.status !== 'active' || state.card.kind !== 'statement') {
		return { ...state, clusterResult };
	}

	return {
		...state,
		clusterResult,
		card: {
			...state.card,
			activity: {
				liveParticipantCount: snapshot.activeParticipantCount,
				asOf: snapshot.asOf
			}
		}
	};
}
