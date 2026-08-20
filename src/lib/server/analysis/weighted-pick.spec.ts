import { describe, expect, it } from 'vitest';
import { pickWeightedRandom, unitInterval } from './weighted-pick';

describe('pickWeightedRandom', () => {
	const items = [
		{ id: 'low', weight: 0.1 },
		{ id: 'high', weight: 0.9 }
	];

	it('is stable for the same seed and candidates', () => {
		const first = pickWeightedRandom('seed-a', items);
		expect(first).toBe(pickWeightedRandom('seed-a', items));
		expect(first).toBeTruthy();
	});

	it('returns null when there are no candidates', () => {
		expect(pickWeightedRandom('seed', [])).toBeNull();
	});

	it('favors higher polarization across many seeds', () => {
		let high = 0;
		for (let index = 0; index < 400; index += 1) {
			if (pickWeightedRandom(`trial-${index}`, items) === 'high') high += 1;
		}
		expect(high).toBeGreaterThan(250);
	});

	it('keeps unit draws in (0, 1]', () => {
		const value = unitInterval('x');
		expect(value).toBeGreaterThan(0);
		expect(value).toBeLessThanOrEqual(1);
	});
});
