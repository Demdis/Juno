import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import Button from './button.svelte';

describe('Button', () => {
	it('renders an accessible button', async () => {
		await render(Button, {
			children: createRawSnippet(() => ({ render: () => '<span>Vote</span>' }))
		});

		await expect.element(page.getByRole('button', { name: 'Vote' })).toBeVisible();
	});
});
