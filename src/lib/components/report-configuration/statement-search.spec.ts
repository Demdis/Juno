import { describe, expect, it } from 'vitest';
import { matchesStatementSearch } from './statement-search';

const statement = { id: 's12', number: 12, body: 'Build 120 new homes by 2030' };

describe('matchesStatementSearch', () => {
	it('matches the stored number with or without #', () => {
		expect(matchesStatementSearch(statement, '#12')).toBe(true);
		expect(matchesStatementSearch(statement, '12')).toBe(true);
		expect(matchesStatementSearch(statement, '#1')).toBe(false);
	});

	it('matches text case-insensitively, including numbers in the text', () => {
		expect(matchesStatementSearch(statement, 'NEW homes')).toBe(true);
		expect(matchesStatementSearch(statement, '2030')).toBe(true);
		expect(matchesStatementSearch(statement, 'parks')).toBe(false);
		expect(matchesStatementSearch(statement, '  ')).toBe(true);
	});
});
