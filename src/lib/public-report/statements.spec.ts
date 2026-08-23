import { describe, expect, it } from 'vitest';
import { sortPublicReportStatements } from './statements';

const statements = [
	{
		statementNumber: 2,
		consensusRank: 1,
		overall: { agree: 8, disagree: 1, skip: 1 },
		groups: [{ clusterId: 'a', label: 'A', agree: 2, disagree: 7, skip: 1 }]
	},
	{
		statementNumber: 1,
		consensusRank: 3,
		overall: { agree: 1, disagree: 8, skip: 1 },
		groups: [{ clusterId: 'a', label: 'A', agree: 8, disagree: 1, skip: 1 }]
	},
	{
		statementNumber: 3,
		consensusRank: 2,
		overall: { agree: 1, disagree: 1, skip: 8 },
		groups: [{ clusterId: 'a', label: 'A', agree: 1, disagree: 1, skip: 8 }]
	}
];

const numbers = (sort: Parameters<typeof sortPublicReportStatements>[1]) =>
	sortPublicReportStatements(statements, sort).map((statement) => statement.statementNumber);

describe('sortPublicReportStatements', () => {
	it('sorts by statement number in either direction', () => {
		expect(numbers('number-ascending')).toEqual([1, 2, 3]);
		expect(numbers('number-descending')).toEqual([3, 2, 1]);
	});

	it('sorts by consensus in either direction', () => {
		expect(numbers('consensuality')).toEqual([2, 3, 1]);
		expect(numbers('least-consensual')).toEqual([1, 3, 2]);
	});

	it('sorts by the overall vote distribution', () => {
		expect(numbers('most-agree')).toEqual([2, 1, 3]);
		expect(numbers('most-disagree')).toEqual([1, 2, 3]);
		expect(numbers('most-skip')).toEqual([3, 1, 2]);
	});

	it('sorts by a selected group vote distribution', () => {
		expect(numbers('group:a:agree')).toEqual([1, 2, 3]);
		expect(numbers('group:a:disagree')).toEqual([2, 1, 3]);
		expect(numbers('group:a:skip')).toEqual([3, 1, 2]);
	});
});
