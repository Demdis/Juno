/** Percent of the frozen report cohort, never of just the respondents. */
export function cohortPercentage(count: number, participantCount: number): number | null {
	if (participantCount <= 0) return null;
	return Math.round((count / participantCount) * 1000) / 10;
}
