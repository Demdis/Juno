import { expect, test } from '@playwright/test';

test('serves the application and executes a remote function', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('heading', { name: 'Juno' })).toBeVisible();
	await expect(page.getByText('Running on Cloudflare Workers')).toBeVisible();
	await expect(page.getByText('Remote functions: enabled')).toBeVisible();
});

test('serves Better Auth from the SvelteKit hook', async ({ request }) => {
	const response = await request.get('/api/auth/get-session');

	expect(response.status()).toBe(200);
	expect(await response.json()).toBeNull();
});
