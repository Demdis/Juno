import type { PublicReportStatementResult } from './contracts';

export type PublicReportStatementSort = 'number-ascending' | 'number-descending' | 'consensuality';

type SortableStatement = Pick<PublicReportStatementResult, 'statementNumber' | 'consensusRank'>;

export function sortPublicReportStatements<T extends SortableStatement>(
	statements: readonly T[],
	sort: PublicReportStatementSort
): T[] {
	return [...statements].sort((left, right) => {
		if (sort === 'consensuality') {
			return (
				left.consensusRank - right.consensusRank || left.statementNumber - right.statementNumber
			);
		}

		return sort === 'number-descending'
			? right.statementNumber - left.statementNumber
			: left.statementNumber - right.statementNumber;
	});
}
