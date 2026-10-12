import { describe, expect, it } from 'vitest';
import { createActivityTimeline } from './conversation-activity-timeline';

describe('createActivityTimeline', () => {
	it('returns no steps without activity', () => {
		expect(
			createActivityTimeline(new Date(0), { statementCreatedAt: [], votes: [], participants: [] })
		).toEqual([]);
	});

	it('accumulates totals and clustered and unclustered votes and participants per timestamp', () => {
		const at = (seconds: number) => new Date(seconds * 1000);
		expect(
			createActivityTimeline(at(0), {
				statementCreatedAt: [at(1)],
				votes: [
					{ castAt: at(2), clustered: true },
					{ castAt: at(2), clustered: false },
					{ castAt: at(3), clustered: false }
				],
				participants: [
					{ firstSubmittedAt: at(2), clustered: true },
					{ firstSubmittedAt: at(2), clustered: false }
				]
			})
		).toEqual([
			{
				at: 0,
				statements: 0,
				votes: 0,
				participants: 0,
				clusteredVotes: 0,
				unclusteredVotes: 0,
				clusteredParticipants: 0,
				unclusteredParticipants: 0
			},
			{
				at: 1000,
				statements: 1,
				votes: 0,
				participants: 0,
				clusteredVotes: 0,
				unclusteredVotes: 0,
				clusteredParticipants: 0,
				unclusteredParticipants: 0
			},
			{
				at: 2000,
				statements: 1,
				votes: 2,
				participants: 2,
				clusteredVotes: 1,
				unclusteredVotes: 1,
				clusteredParticipants: 1,
				unclusteredParticipants: 1
			},
			{
				at: 3000,
				statements: 1,
				votes: 3,
				participants: 2,
				clusteredVotes: 1,
				unclusteredVotes: 2,
				clusteredParticipants: 1,
				unclusteredParticipants: 1
			}
		]);
	});

	it('starts at the earliest event when activity predates the conversation record', () => {
		const timeline = createActivityTimeline(new Date(5000), {
			statementCreatedAt: [new Date(2000)],
			votes: [],
			participants: []
		});
		expect(timeline.map(({ at, statements }) => ({ at, statements }))).toEqual([
			{ at: 2000, statements: 0 },
			{ at: 2000, statements: 1 }
		]);
	});
});
