import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MultipleSelectCard from './multiple-select-card.svelte';

describe('MultipleSelectCard Other option', () => {
	it('counts Other toward the selection limit and submits its text separately', async () => {
		const oncontinue = vi.fn();
		await render(MultipleSelectCard, {
			prompt: 'Which services do you use?',
			options: [
				{ value: 'bus', label: 'Bus' },
				{ value: 'rail', label: 'Rail' }
			],
			other: { label: 'Another service', placeholder: 'Name the service', maxLength: 80 },
			maxSelections: 2,
			required: true,
			oncontinue
		});

		await userEvent.click(page.getByRole('checkbox', { name: 'Bus' }));
		await userEvent.click(page.getByRole('checkbox', { name: 'Another service' }));
		await expect.element(page.getByRole('checkbox', { name: 'Rail' })).toBeDisabled();
		const otherInput = page.getByRole('textbox', { name: 'Another service' });
		await userEvent.fill(otherInput, '  Community shuttle  ');
		await userEvent.click(page.getByRole('button', { name: 'Continue' }));

		expect(oncontinue).toHaveBeenCalledWith({
			values: ['bus'],
			otherText: '  Community shuttle  '
		});
	});
});
