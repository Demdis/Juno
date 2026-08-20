import type {
	ConversationLiveSnapshot,
	ConversationLiveUsersEvent,
	ConversationVotingState
} from './contracts';

export function shouldRefreshForEligibilityChange(state: ConversationVotingState): boolean {
	return state.status === 'completed';
}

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

export function applyLiveUsersEvent(
	state: ConversationVotingState,
	event: ConversationLiveUsersEvent
): ConversationVotingState {
	if (state.status !== 'active' || state.card.kind !== 'statement') return state;
	return {
		...state,
		card: {
			...state.card,
			activity: {
				liveParticipantCount: event.count,
				asOf: event.asOf
			}
		}
	};
}
