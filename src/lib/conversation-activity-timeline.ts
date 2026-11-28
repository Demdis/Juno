type ActivityEvent = {
	at: Date;
	kind: 'statement' | 'vote' | 'participant';
	clustered: boolean;
};

/**
 * Builds cumulative activity steps for the organization-admin overview chart. Clustered totals count
 * votes and participants assigned to a group in the active published clustering result; unclustered
 * totals count the rest, so `clustered + unclustered` always equals the overall total.
 */
export const createActivityTimeline = (
	conversationCreatedAt: Date,
	activity: {
		statementCreatedAt: Date[];
		votes: Array<{ castAt: Date; clustered: boolean }>;
		participants: Array<{ firstSubmittedAt: Date; clustered: boolean }>;
	}
) => {
	const events: ActivityEvent[] = [
		...activity.statementCreatedAt.map((at) => ({
			at,
			kind: 'statement' as const,
			clustered: true
		})),
		...activity.votes.map(({ castAt, clustered }) => ({
			at: castAt,
			kind: 'vote' as const,
			clustered
		})),
		...activity.participants.map(({ firstSubmittedAt, clustered }) => ({
			at: firstSubmittedAt,
			kind: 'participant' as const,
			clustered
		}))
	].sort((left, right) => left.at.getTime() - right.at.getTime());
	if (events.length === 0) return [];

	const totals = {
		statements: 0,
		votes: 0,
		participants: 0,
		clusteredVotes: 0,
		unclusteredVotes: 0,
		clusteredParticipants: 0,
		unclusteredParticipants: 0
	};
	// Imported or backfilled activity can predate the conversation record; never start the chart
	// after its first event, or the step path would run outside the time domain.
	const start = Math.min(conversationCreatedAt.getTime(), events[0].at.getTime());
	const timeline = [{ at: start, ...totals }];
	for (let index = 0; index < events.length;) {
		const timestamp = events[index].at.getTime();
		while (index < events.length && events[index].at.getTime() === timestamp) {
			const event = events[index];
			if (event.kind === 'statement') totals.statements += 1;
			else if (event.kind === 'vote') {
				totals.votes += 1;
				if (event.clustered) totals.clusteredVotes += 1;
				else totals.unclusteredVotes += 1;
			} else {
				totals.participants += 1;
				if (event.clustered) totals.clusteredParticipants += 1;
				else totals.unclusteredParticipants += 1;
			}
			index += 1;
		}
		timeline.push({ at: timestamp, ...totals });
	}

	return timeline;
};
