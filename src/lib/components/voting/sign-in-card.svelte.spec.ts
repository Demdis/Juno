import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SignInCard from './sign-in-card.svelte';

describe('SignInCard', () => {
	it('offers both authentication paths and lets the participant skip', async () => {
		const onskip = vi.fn();
		await render(SignInCard, {
			title: 'Keep your participation',
			body: 'Connect future activity to your account.',
			onskip
		});

		await expect
			.element(page.getByRole('heading', { name: 'Keep your participation' }))
			.toBeVisible();
		await expect
			.element(page.getByRole('link', { name: 'Sign in' }))
			.toHaveAttribute('href', expect.stringMatching(/^\/auth\/sign-in\?redirectTo=%2F/));
		await expect
			.element(page.getByRole('link', { name: 'Create account' }))
			.toHaveAttribute('href', expect.stringMatching(/^\/auth\/sign-up\?redirectTo=%2F/));
		await expect.element(page.getByTestId('sign-in-action-icon')).toBeVisible();
		await expect.element(page.getByTestId('create-account-action-icon')).toBeVisible();
		await expect.element(page.getByTestId('skip-action-icon')).toBeVisible();
		await page.getByRole('button', { name: 'Skip' }).click();
		expect(onskip).toHaveBeenCalledOnce();
	});
});
