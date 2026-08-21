import { describe, expect, it } from 'vitest';
import { sortPublicReportStatements } from './statements';

const statements = [
	{ statementNumber: 2, consensusRank: 1 },
	{ statementNumber: 1, consensusRank: 3 },
	{ statementNumber: 3, consensusRank: 2 }
];

describe('sortPublicReportStatements', () => {
	it('sorts by statement number in either direction', () => {
		expect(
			sortPublicReportStatements(statements, 'number-ascending').map(
				(statement) => statement.statementNumber
			)
		).toEqual([1, 2, 3]);
		expect(
			sortPublicReportStatements(statements, 'number-descending').map(
				(statement) => statement.statementNumber
			)
		).toEqual([3, 2, 1]);
	});

	it('sorts from most to least consensual', () => {
		expect(
			sortPublicReportStatements(statements, 'consensuality').map(
				(statement) => statement.statementNumber
			)
		).toEqual([2, 3, 1]);
	});
});
