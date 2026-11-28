import { describe, expect, it } from 'vitest';
import { applyLiveUsersEvent, shouldRefreshForEligibilityChange } from './live-state';
import type { ConversationVotingState } from './contracts';

const statementState = {
	status: 'active',
	conversation: { id: 'conv_1', title: 'Demo' },
	progress: { completed: 1, target: 8, available: 8 },
	clusterResult: { status: 'unavailable' },
	card: {
		kind: 'statement',
		cardInstanceId: 'card_1',
		statement: { text: 'Example', attribution: 'Participant' }
	}
} as ConversationVotingState;

describe('eligibility changes', () => {
	it('refreshes only participants who had finished voting', () => {
		const completedState: ConversationVotingState = {
			status: 'completed',
			conversation: { id: 'conv_1', title: 'Demo' },
			progress: { completed: 8, target: 8, available: 8 },
			clusterResult: { status: 'unavailable' },
			reason: 'answered-all'
		};

		expect(shouldRefreshForEligibilityChange(completedState)).toBe(true);
		expect(shouldRefreshForEligibilityChange(statementState)).toBe(false);
	});
});

describe('applyLiveUsersEvent', () => {
	it('updates the statement card live count', () => {
		const next = applyLiveUsersEvent(statementState, {
			type: 'live-users',
			count: 11,
			asOf: '2026-08-20T10:00:00.000Z'
		});
		expect(next.status).toBe('active');
		if (next.status !== 'active' || next.card.kind !== 'statement') {
			throw new Error('expected statement card');
		}
		expect(next.card.activity).toEqual({
			liveParticipantCount: 11,
			asOf: '2026-08-20T10:00:00.000Z'
		});
	});
});
