import { describe, expect, it } from 'vitest';
import { stableRandomStatementOffset } from './participant-conversation';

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
