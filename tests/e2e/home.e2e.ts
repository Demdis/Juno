import { expect, test } from '@playwright/test';

test('redirects the root page to sign in', async ({ page }) => {
	await page.goto('/');

	expect(page.url()).toMatch(/\/auth\/sign-in$/);
	await expect(page.getByRole('heading')).toBeVisible();
});

test('serves Better Auth from the SvelteKit hook', async ({ request }) => {
	const response = await request.get('/api/auth/get-session');

	expect(response.status()).toBe(200);
	expect(await response.json()).toBeNull();
});
