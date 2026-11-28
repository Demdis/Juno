import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import StatementVotingCard from './statement-voting-card.svelte';

describe('StatementVotingCard', () => {
	it('omits an avatar when the statement has no author picture', async () => {
		const screen = await render(StatementVotingCard, {
			statement: 'Cities should plant more trees.',
			attribution: '',
			current: 1,
			total: 3
		});

		expect(screen.container.querySelector('[data-slot="blob-avatar"]')).toBeNull();
		expect(screen.container.querySelector('img')).toBeNull();
	});

	it('hides completed milestone progress while keeping the translation control', async () => {
		const screen = await render(StatementVotingCard, {
			statement: 'Translated statement',
			attribution: 'Participant',
			current: 10,
			total: 10,
			showProgress: false,
			translation: {
				displayedLanguage: 'sk',
				originalLanguage: 'en',
				languages: [
					{ language: 'en', label: 'English', text: 'Original statement', isOriginal: true },
					{ language: 'sk', label: 'Slovenčina', text: 'Translated statement' }
				]
			}
		});

		expect(screen.container.querySelector('[role="progressbar"]')).toBeNull();
		expect(screen.container.textContent).not.toContain('10/10');
		await expect
			.element(page.getByRole('button', { name: 'Translated (Show original)' }))
			.toBeVisible();
	});

	it('renders configured wording and still submits canonical vote values', async () => {
		const onvote = vi.fn();
		await render(StatementVotingCard, {
			statement: 'Mestá by mali vysádzať viac stromov.',
			attribution: 'Účastník',
			current: 1,
			total: 3,
			onvote,
			votingButtons: {
				defaultLanguage: 'sk',
				icons: { disagree: 'x', skip: 'none', agree: 'check' },
				translations: {
					sk: { disagree: 'Som proti', skip: 'Neviem', agree: 'Som za' }
				}
			}
		});

		const actions = page.getByRole('button');
		await expect.element(actions.nth(0)).toHaveAccessibleName('Som za');
		await expect.element(actions.nth(1)).toHaveAccessibleName('Neviem');
		await expect.element(actions.nth(2)).toHaveAccessibleName('Som proti');
		await page.getByRole('button', { name: 'Som za' }).click();
		expect(onvote).toHaveBeenCalledWith('agree');
	});

	it('uses the wording for the language displayed on the statement', async () => {
		await render(StatementVotingCard, {
			statement: 'Pôvodný výrok',
			attribution: 'Účastník',
			current: 1,
			total: 3,
			translation: {
				displayedLanguage: 'cs',
				originalLanguage: 'sk',
				languages: [
					{ language: 'sk', label: 'Slovenčina', text: 'Pôvodný výrok', isOriginal: true },
					{ language: 'cs', label: 'Čeština', text: 'Přeložený výrok' }
				]
			},
			votingButtons: {
				defaultLanguage: 'sk',
				icons: { disagree: 'x', skip: 'arrow-right', agree: 'check' },
				translations: {
					sk: { disagree: 'Proti', skip: 'Neviem', agree: 'Za' },
					cs: { disagree: 'Nesouhlasím', skip: 'Nevím', agree: 'Souhlasím' }
				}
			}
		});

		await expect
			.element(page.getByRole('button', { name: 'Nesouhlasím', exact: true }))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Nevím', exact: true })).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Souhlasím', exact: true }))
			.toBeVisible();
	});

	it('switches only the displayed statement text and wording', async () => {
		await render(StatementVotingCard, {
			statement: 'Pôvodný výrok',
			attribution: 'Účastník',
			current: 1,
			total: 3,
			translation: {
				displayedLanguage: 'cs',
				originalLanguage: 'sk',
				languages: [
					{ language: 'sk', label: 'Slovenčina', text: 'Pôvodný výrok', isOriginal: true },
					{ language: 'cs', label: 'Čeština', text: 'Přeložený výrok' }
				]
			},
			votingButtons: {
				defaultLanguage: 'sk',
				icons: { disagree: 'x', skip: 'arrow-right', agree: 'check' },
				translations: {
					sk: { disagree: 'Proti', skip: 'Neviem', agree: 'Za' },
					cs: { disagree: 'Nesouhlasím', skip: 'Nevím', agree: 'Souhlasím' }
				}
			}
		});

		await expect.element(page.getByText('Přeložený výrok')).toBeVisible();
		await page.getByRole('button', { name: 'Translated (Show original)' }).click();
		await page.getByRole('menuitemradio', { name: 'Slovenčina (original)' }).click();

		await expect.element(page.getByText('Pôvodný výrok')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Proti', exact: true })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Neviem', exact: true })).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Za', exact: true })).toBeVisible();
	});
});
