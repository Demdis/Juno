import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SingleSelectCard from './single-select-card.svelte';

describe('SingleSelectCard Other option', () => {
	it('collects free text only when the configured Other option is selected', async () => {
		const oncontinue = vi.fn();
		await render(SingleSelectCard, {
			prompt: 'Where do you live?',
			options: [{ value: 'city', label: 'A city' }],
			other: { label: 'Somewhere else', placeholder: 'Describe the area', maxLength: 80 },
			required: true,
			oncontinue
		});

		const continueButton = page.getByRole('button', { name: 'Continue' });
		await expect.element(continueButton).toBeDisabled();
		await userEvent.click(page.getByRole('radio', { name: 'Somewhere else' }));
		const otherInput = page.getByRole('textbox', { name: 'Somewhere else' });
		await expect.element(otherInput).toBeVisible();
		await expect.element(continueButton).toBeDisabled();
		await userEvent.fill(otherInput, '  An island  ');
		await expect.element(continueButton).toBeEnabled();
		await userEvent.click(continueButton);

		expect(oncontinue).toHaveBeenCalledWith({ value: null, otherText: '  An island  ' });
	});
});
