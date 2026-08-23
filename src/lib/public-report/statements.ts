import type { PublicReportStatementResult, PublicReportVoteBreakdown } from './contracts';

export type PublicReportStatementSort =
	| 'number-ascending'
	| 'number-descending'
	| 'consensuality'
	| 'least-consensual'
	| 'most-agree'
	| 'most-disagree'
	| 'most-skip'
	| `group:${string}:${'agree' | 'disagree' | 'skip'}`;

type SortableStatement = Pick<
	PublicReportStatementResult,
	'statementNumber' | 'consensusRank' | 'overall' | 'groups'
>;

const voteShare = (votes: PublicReportVoteBreakdown, value: keyof PublicReportVoteBreakdown) => {
	const total = votes.agree + votes.disagree + votes.skip;
	return total === 0 ? 0 : votes[value] / total;
};

export function sortPublicReportStatements<T extends SortableStatement>(
	statements: readonly T[],
	sort: PublicReportStatementSort
): T[] {
	return [...statements].sort((left, right) => {
		if (sort === 'consensuality' || sort === 'least-consensual') {
			const direction = sort === 'consensuality' ? 1 : -1;
			return (
				direction * (left.consensusRank - right.consensusRank) ||
				left.statementNumber - right.statementNumber
			);
		}

		if (sort === 'most-agree' || sort === 'most-disagree' || sort === 'most-skip') {
			const value = sort.slice('most-'.length) as keyof PublicReportVoteBreakdown;
			return (
				voteShare(right.overall, value) - voteShare(left.overall, value) ||
				left.statementNumber - right.statementNumber
			);
		}

		if (sort.startsWith('group:')) {
			const [, clusterId, value] = sort.split(':') as [
				'group',
				string,
				keyof PublicReportVoteBreakdown
			];
			const leftVotes = left.groups.find((group) => group.clusterId === clusterId);
			const rightVotes = right.groups.find((group) => group.clusterId === clusterId);
			return (
				voteShare(rightVotes ?? { agree: 0, disagree: 0, skip: 0 }, value) -
					voteShare(leftVotes ?? { agree: 0, disagree: 0, skip: 0 }, value) ||
				left.statementNumber - right.statementNumber
			);
		}

		return sort === 'number-descending'
			? right.statementNumber - left.statementNumber
			: left.statementNumber - right.statementNumber;
	});
}
