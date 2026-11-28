import { describe, expect, it } from 'vitest';
import {
	shouldOfferClusterResultCutover,
	stableRandomStatementOffset
} from './participant-conversation';

describe('stableRandomStatementOffset', () => {
	it('returns a stable canonical offset for repeated state and submission checks', () => {
		const first = stableRandomStatementOffset(
			'organization-1',
			'conversation-1',
			'participant-1',
			17
		);
		const repeated = stableRandomStatementOffset(
			'organization-1',
			'conversation-1',
			'participant-1',
			17
		);

		expect(repeated).toBe(first);
		expect(first).toBeGreaterThanOrEqual(0);
		expect(first).toBeLessThan(17);
	});

	it('returns zero when there are no random fallback candidates', () => {
		expect(
			stableRandomStatementOffset('organization-1', 'conversation-1', 'participant-1', 0)
		).toBe(0);
	});
});

describe('shouldOfferClusterResultCutover', () => {
	it('shows the cluster-result after the initial target even if sequence index skipped it', () => {
		expect(
			shouldOfferClusterResultCutover({
				initialStageActive: true,
				answeredStatementCount: 30,
				progressTarget: 10
			})
		).toBe(true);
	});

	it('keeps offering statements before the initial target', () => {
		expect(
			shouldOfferClusterResultCutover({
				initialStageActive: true,
				answeredStatementCount: 9,
				progressTarget: 10
			})
		).toBe(false);
	});

	it('does not cut over after the cluster-result has been acknowledged', () => {
		expect(
			shouldOfferClusterResultCutover({
				initialStageActive: false,
				answeredStatementCount: 30,
				progressTarget: 120
			})
		).toBe(false);
	});
});
