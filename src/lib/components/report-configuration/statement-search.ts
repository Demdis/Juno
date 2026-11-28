export type StatementOption = { id: string; number: number; body: string };

/**
 * Matches a statement by its stored display number (`#12` or `12`) or by text. A bare number also
 * matches statement text containing it, so searching for years or amounts keeps working.
 */
export function matchesStatementSearch(statement: StatementOption, search: string): boolean {
	const query = search.trim().toLocaleLowerCase();
	if (!query) return true;
	const numberQuery = query.match(/^#?(\d+)$/);
	if (numberQuery && statement.number === Number(numberQuery[1])) return true;
	if (query.startsWith('#') && numberQuery) return false;
	return statement.body.toLocaleLowerCase().includes(query);
}
