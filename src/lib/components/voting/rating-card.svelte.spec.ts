import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RatingCard from './rating-card.svelte';

describe('RatingCard', () => {
	it('fills stars through the selected value and submits that integer', async () => {
		const oncontinue = vi.fn();
		await render(RatingCard, {
			prompt: 'How important is this issue to you personally?',
			ratingType: 'stars',
			min: 0,
			max: 5,
			required: true,
			oncontinue
		});

		const continueButton = page.getByRole('button', { name: 'Continue' });
		await expect.element(continueButton).toBeDisabled();
		await userEvent.click(page.getByRole('radio', { name: '4 of 5' }));
		await expect.element(continueButton).toBeEnabled();
		await userEvent.click(continueButton);

		expect(oncontinue).toHaveBeenCalledWith(4);
	});

	it('keeps continue disabled until a star is chosen', async () => {
		await render(RatingCard, {
			prompt: 'How important is this issue to you personally?',
			ratingType: 'stars',
			min: 0,
			max: 5,
			required: true
		});

		await expect.element(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
		await expect.element(page.getByRole('radio', { name: '1 of 5' })).toBeVisible();
	});
});
