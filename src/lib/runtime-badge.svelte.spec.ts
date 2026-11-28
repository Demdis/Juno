import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import RuntimeBadge from './runtime-badge.svelte';

describe('RuntimeBadge', () => {
	it('renders the runtime name', async () => {
		await render(RuntimeBadge, { runtime: 'Cloudflare Workers' });

		await expect.element(page.getByText('Running on Cloudflare Workers')).toBeVisible();
	});
});
