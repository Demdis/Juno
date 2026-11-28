import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AgreementCard from './agreement-card.svelte';

describe('AgreementCard', () => {
	it('uses platform actions and emits a metadata agreement value', async () => {
		const onanswer = vi.fn();
		await render(AgreementCard, {
			prompt: 'Public transport should be free.',
			onanswer
		});

		await expect.element(page.getByText('Public transport should be free.')).toBeVisible();
		const actions = page.getByRole('button');
		await expect.element(actions.nth(0)).toHaveAccessibleName('Agree');
		await expect.element(actions.nth(1)).toHaveAccessibleName('Skip');
		await expect.element(actions.nth(2)).toHaveAccessibleName('Disagree');
		await page.getByRole('button', { name: 'Agree', exact: true }).click();
		expect(onanswer).toHaveBeenCalledWith('agree');
	});
});
