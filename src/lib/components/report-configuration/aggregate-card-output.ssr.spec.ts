import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import AggregateCardOutput from './aggregate-card-output.svelte';
import type { AnalysisCardOutput } from '$lib/server/repositories/analysis-card-output';

const rating: AnalysisCardOutput = {
	schemaVersion: 1,
	card: {
		id: 'frozen-card',
		number: 2,
		kind: 'rating',
		prompt: 'Frozen prompt?',
		choices: [
			{ value: '1', label: '1' },
			{ value: '5', label: '5' }
		]
	},
	participantCount: 4,
	submittedCount: 2,
	answeredCount: 2,
	otherCount: 0,
	buckets: [
		{ value: '1', count: 1 },
		{ value: '5', count: 1 }
	],
	rating: { min: 1, max: 5, count: 2, sum: 6, mean: 3 }
};
const renderRating = (card: AnalysisCardOutput['card']) =>
	render(AggregateCardOutput, {
		props: {
			output: {
				status: 'available',
				resultId: 'frozen-result',
				unavailableCardIds: [],
				outputs: [{ ...rating, card }]
			}
		}
	}).body;

describe('aggregate output server rendering', () => {
	it('renders only frozen DTO endpoint labels, escaping authored content', () => {
		// There is intentionally no live card/configuration prop or repository lookup.
		const body = renderRating({
			...rating.card,
			lowLabel: '<img src=x onerror=alert(1)> Never',
			highLabel: '<strong>Always</strong>'
		});
		expect(body).toContain('1: &lt;img src=x onerror=alert(1)> Never');
		expect(body).toContain('5: &lt;strong>Always&lt;/strong>');
		expect(body).not.toContain('<img');
		expect(body).not.toContain('<strong>');
		expect(body).toContain('Frozen prompt?');
	});
	it('keeps version-one projections without endpoint labels readable', () => {
		const body = renderRating(rating.card);
		expect(body.replace(/\s+/g, ' ')).toContain('Mean rating: 3.00 (rating count: 2; scale 1–5).');
		expect(body).not.toContain('undefined');
		expect(body).toContain('1 / 4 · 25%');
	});
	it('preserves endpoint meaning even when there are no ratings', () => {
		const { body } = render(AggregateCardOutput, {
			props: {
				output: {
					status: 'available',
					resultId: 'frozen-result',
					unavailableCardIds: [],
					outputs: [
						{
							...rating,
							card: { ...rating.card, lowLabel: 'Never', highLabel: 'Always' },
							answeredCount: 0,
							rating: { min: 1, max: 5, count: 0, sum: 0, mean: null }
						}
					]
				}
			}
		});
		expect(body).toContain('1: Never');
		expect(body).toContain('5: Always');
		expect(body).not.toContain('Mean rating:');
	});
	it('renders canonical counts without JavaScript or fetching', () => {
		const { body } = render(AggregateCardOutput, {
			props: {
				output: {
					status: 'available',
					resultId: 'frozen-result',
					unavailableCardIds: [],
					outputs: [
						{
							schemaVersion: 1,
							card: {
								id: 'card',
								number: 1,
								kind: 'agreement',
								prompt: 'Support?',
								choices: [{ value: 'agree', label: 'Agree' }]
							},
							participantCount: 2,
							submittedCount: 1,
							answeredCount: 1,
							otherCount: 0,
							buckets: [{ value: 'agree', count: 1 }],
							rating: null
						}
					]
				}
			}
		});
		expect(body).toContain('1 / 2 · 50%');
		expect(body.replace(/\s+/g, ' ')).toContain(
			'Selected cohort: 2 participants, including any not placed in an opinion group. Submitted: 1. Answered: 1.'
		);
		expect(body).not.toContain('href=');
	});
});
