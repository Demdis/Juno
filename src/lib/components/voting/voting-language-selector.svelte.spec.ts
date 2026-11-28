import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import VotingLanguageSelector from './voting-language-selector.svelte';

const languages = [
	{ code: 'en', label: 'English' },
	{ code: 'sk', label: 'Slovenčina' }
];

describe('VotingLanguageSelector', () => {
	it('shows the current language and emits a configured language choice', async () => {
		const onchange = vi.fn().mockResolvedValue(undefined);
		await render(VotingLanguageSelector, {
			languages,
			currentLanguage: 'en',
			onchange
		});

		await page.getByRole('button', { name: 'Language: English' }).click();
		await expect.element(page.getByText('Choose language')).toBeVisible();
		await page.getByRole('menuitemradio', { name: 'Slovenčina' }).click();

		expect(onchange).toHaveBeenCalledWith('sk');
	});

	it('shows an administration shortcut when an admin link is provided', async () => {
		await render(VotingLanguageSelector, {
			languages,
			currentLanguage: 'en',
			administrationHref: '/o/demo/admin/conversations/example',
			onchange: vi.fn().mockResolvedValue(undefined)
		});

		await page.getByRole('button', { name: 'Language: English' }).click();
		await expect
			.element(page.getByRole('menuitem', { name: 'Admin' }))
			.toHaveAttribute('href', '/o/demo/admin/conversations/example');
	});

	it('reports a failed preference change', async () => {
		await render(VotingLanguageSelector, {
			languages,
			currentLanguage: 'en',
			onchange: vi.fn().mockRejectedValue(new Error('failed'))
		});

		await page.getByRole('button', { name: 'Language: English' }).click();
		await page.getByRole('menuitemradio', { name: 'Slovenčina' }).click();

		await expect
			.element(page.getByText('The language could not be changed. Please try again.'))
			.toBeVisible();
	});
});
