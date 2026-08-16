import { describe, expect, it } from 'vitest';
import { isRapidVotingWindow } from './conversation-vote-abuse';

describe('rapid voting window', () => {
	it('detects five votes inside five seconds', () => {
		expect(isRapidVotingWindow([0, 1_000, 2_000, 3_500, 5_000].map((time) => new Date(time)))).toBe(
			true
		);
	});

	it('does not detect fewer than five votes', () => {
		expect(isRapidVotingWindow([0, 100, 200, 300].map((time) => new Date(time)))).toBe(false);
	});

	it('does not detect five votes outside five seconds', () => {
		expect(isRapidVotingWindow([0, 1_000, 2_000, 3_500, 5_001].map((time) => new Date(time)))).toBe(
			false
		);
	});
});
