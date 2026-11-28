import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AggregateCardOutput from './aggregate-card-output.svelte';
import { cohortPercentage } from './aggregate-card-output';
import type {
	AnalysisCardOutput,
	AnalysisCardOutputRead
} from '$lib/server/repositories/analysis-card-output';

const aggregate: AnalysisCardOutput = {
	schemaVersion: 1,
	card: {
		id: 'card',
		number: 1,
		kind: 'single-select',
		prompt: 'Education?',
		choices: [
			{ value: 'uni', label: 'University' },
			{ value: 'other', label: 'Other' }
		]
	},
	participantCount: 4,
	submittedCount: 2,
	answeredCount: 2,
	otherCount: 0,
	buckets: [
		{ value: 'uni', count: 2 },
		{ value: 'other', count: 0 }
	],
	rating: null
};
const available = (value = aggregate): AnalysisCardOutputRead => ({
	status: 'available',
	resultId: 'result',
	outputs: [value],
	unavailableCardIds: []
});

describe('frozen aggregate card output', () => {
	it('shows counts including zero, with cohort rather than answered denominator', async () => {
		await render(AggregateCardOutput, { output: available() });
		await expect.element(page.getByText('2 / 4 · 50%', { exact: true })).toBeVisible();
		await expect.element(page.getByText('0 / 4 · 0%', { exact: true })).toBeVisible();
		await expect
			.element(
				page.getByText(
					'Selected cohort: 4 participants, including any not placed in an opinion group. Submitted: 2. Answered: 2.'
				)
			)
			.toBeVisible();
		expect(document.querySelectorAll('a')).toHaveLength(0);
	});
	it('renders a zero cohort honestly without NaN or invented percentages', async () => {
		await render(AggregateCardOutput, {
			output: available({
				...aggregate,
				participantCount: 0,
				submittedCount: 0,
				answeredCount: 0,
				buckets: aggregate.buckets.map((bucket) => ({ ...bucket, count: 0 }))
			})
		});
		await expect.element(page.getByText('No participants in this analyzed cohort.')).toBeVisible();
		expect(document.body.textContent).not.toContain('NaN');
		expect(cohortPercentage(0, 0)).toBeNull();
	});
	it('distinguishes no answers from unavailable projection', async () => {
		await render(AggregateCardOutput, {
			output: available({
				...aggregate,
				answeredCount: 0,
				submittedCount: 0,
				buckets: aggregate.buckets.map((bucket) => ({ ...bucket, count: 0 }))
			})
		});
		await expect
			.element(page.getByText('No answers recorded for this card in this result.'))
			.toBeVisible();
	});
	it('explains missing historical/new-card data without disclosing IDs or links', async () => {
		await render(AggregateCardOutput, {
			output: {
				status: 'unavailable',
				resultId: 'result',
				reason: 'projection-unavailable',
				unavailableCardIds: ['private-card-id']
			}
		});
		await expect
			.element(
				page.getByText(
					'Unavailable selected card results in this saved result: 1. Live answers are not substituted.'
				)
			)
			.toBeVisible();
		expect(document.body.textContent).not.toContain('private-card-id');
		expect(document.querySelectorAll('a')).toHaveLength(0);
	});
	it('renders rating aggregates and a partial missing state together', async () => {
		await render(AggregateCardOutput, {
			output: {
				...available(),
				status: 'available',
				resultId: 'result',
				unavailableCardIds: ['missing'],
				outputs: [
					{
						...aggregate,
						card: { ...aggregate.card, kind: 'rating' },
						rating: { min: 1, max: 5, count: 2, sum: 7, mean: 3.5 }
					}
				]
			}
		});
		await expect
			.element(page.getByText('Mean rating: 3.50 (rating count: 2; scale 1–5).'))
			.toBeVisible();
		await expect
			.element(
				page.getByText(
					'Unavailable selected card results in this saved result: 1. Live answers are not substituted.'
				)
			)
			.toBeVisible();
	});
	it('renders frozen rating endpoints as text without any live configuration lookup', async () => {
		const lowLabel = '<img src=x onerror=alert(1)> Never';
		const highLabel = '<strong>Always</strong>';
		await render(AggregateCardOutput, {
			output: available({
				...aggregate,
				card: {
					...aggregate.card,
					kind: 'rating',
					choices: [
						{ value: '1', label: '1' },
						{ value: '5', label: '5' }
					],
					lowLabel,
					highLabel
				},
				rating: { min: 1, max: 5, count: 2, sum: 7, mean: 3.5 }
			})
		});
		await expect.element(page.getByText(`1: ${lowLabel}`, { exact: true })).toBeVisible();
		await expect.element(page.getByText(`5: ${highLabel}`, { exact: true })).toBeVisible();
		expect(document.querySelector('section img, section strong')).toBeNull();
		await expect
			.element(page.getByText('Mean rating: 3.50 (rating count: 2; scale 1–5).'))
			.toBeVisible();
	});
	it('renders no section when nothing is selected', async () => {
		await render(AggregateCardOutput, {
			output: { status: 'available', resultId: 'result', outputs: [], unavailableCardIds: [] }
		});
		expect(document.querySelector('section[aria-label="Selected card results"]')).toBeNull();
	});
	it('labels multiselect percentages and formats a precise fraction', async () => {
		await render(AggregateCardOutput, {
			output: available({ ...aggregate, card: { ...aggregate.card, kind: 'multiple-select' } })
		});
		await expect
			.element(
				page.getByText(
					'Participants may select more than one option; percentages may total more than 100%.'
				)
			)
			.toBeVisible();
		expect(cohortPercentage(1, 3)).toBe(33.3);
	});
});
