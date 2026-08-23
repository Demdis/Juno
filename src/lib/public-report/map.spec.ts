import { describe, expect, it } from 'vitest';
import {
	createPublicReportMap,
	createUnpersonalizedPublicReportMap,
	publicReportVotePercentages
} from './map';

describe('createPublicReportMap', () => {
	it('keeps the current participant separate and removes all participant identifiers', () => {
		const map = createPublicReportMap(
			[
				{ participantId: 'participant-a', clusterId: 'A', x: 1, y: 2 },
				{ participantId: 'participant-b', clusterId: 'B', x: 3, y: 4 }
			],
			'participant-b'
		);

		expect(map).toEqual({
			points: [{ clusterId: 'A', x: 1, y: 2 }],
			me: { clusterId: 'B', x: 3, y: 4 }
		});
		expect(map.points.every((point) => !('participantId' in point))).toBe(true);
		expect(map.me && !('participantId' in map.me)).toBe(true);
	});

	it('keeps every anonymous point for an unpersonalized report', () => {
		const map = createUnpersonalizedPublicReportMap([
			{ participantId: 'participant-a', clusterId: 'A', x: 1, y: 2 },
			{ participantId: 'participant-b', clusterId: 'B', x: 3, y: 4 }
		]);

		expect(map).toEqual({
			points: [
				{ clusterId: 'A', x: 1, y: 2 },
				{ clusterId: 'B', x: 3, y: 4 }
			],
			me: null
		});
		expect(map.points.every((point) => !('participantId' in point))).toBe(true);
	});
});

describe('publicReportVotePercentages', () => {
	it('normalizes vote totals and handles empty results', () => {
		expect(publicReportVotePercentages({ agree: 8, disagree: 1, skip: 1 })).toEqual({
			agree: 0.8,
			disagree: 0.1,
			skip: 0.1
		});
		expect(publicReportVotePercentages({ agree: 0, disagree: 0, skip: 0 })).toEqual({
			agree: 0,
			disagree: 0,
			skip: 0
		});
	});
});
