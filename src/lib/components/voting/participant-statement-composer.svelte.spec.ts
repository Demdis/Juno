import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ParticipantStatementComposer from './participant-statement-composer.svelte';

describe('ParticipantStatementComposer', () => {
	it('acknowledges a submitted perspective without promising review or changing voting state', async () => {
		const onsubmit = vi.fn().mockResolvedValue(undefined);
		await render(ParticipantStatementComposer, { onsubmit });

		await expect.element(page.getByText('One idea per statement', { exact: true })).toBeVisible();
		await expect.element(page.getByLabelText('Statement guidance')).not.toBeInTheDocument();
		await expect
			.element(page.getByText('Your contribution may be moderated before it appears.'))
			.not.toBeInTheDocument();

		const statementInput = page.getByRole('textbox', { name: 'Your statement' });
		await page.getByText('Is your perspective missing?', { exact: true }).click();
		await expect.element(statementInput).toHaveFocus();
		await statementInput.fill('Public parks should stay open later.');
		await page.getByRole('button', { name: 'Share my statement' }).click();

		await expect.element(page.getByText('Thanks for adding your perspective')).toBeVisible();
		await expect.element(page.getByText('It will appear after review.')).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'Done' })).toBeVisible();
		expect(onsubmit).toHaveBeenCalledWith('Public parks should stay open later.');

		await page.getByRole('button', { name: 'Done' }).click();
		await expect.element(page.getByRole('textbox', { name: 'Your statement' })).toBeVisible();
	});
});
