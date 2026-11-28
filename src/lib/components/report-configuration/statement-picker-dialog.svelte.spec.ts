import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import StatementPickerDialog from './statement-picker-dialog.svelte';

const statements = [
	{ id: 's1', number: 1, body: 'Build more housing.' },
	{ id: 's3', number: 3, body: 'Make parking more expensive.' },
	{ id: 's7', number: 7, body: 'Outer neighbourhoods are neglected.' }
];

describe('StatementPickerDialog', () => {
	it('keeps selections hidden by a later search', async () => {
		const onAdd = vi.fn();
		await render(StatementPickerDialog, { statements, addedIds: [], onAdd });

		await page.getByRole('button', { name: 'Add statements' }).click();
		const search = page.getByPlaceholder('Search by text or number, e.g. #12');

		await search.fill('#3');
		await page.getByRole('checkbox').first().click();
		await search.fill('#7');
		await page.getByRole('checkbox').first().click();
		await search.fill('');

		await expect.element(page.getByText('3 of 3 statements · 2 selected')).toBeVisible();
		await page.getByRole('button', { name: 'Add 2 statements' }).click();
		expect(onAdd).toHaveBeenCalledWith(['s3', 's7'], 2);
	});
});
