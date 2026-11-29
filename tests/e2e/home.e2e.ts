import { expect, test } from '@playwright/test';

test('serves the landing page at the root', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveURL(/\/$/);
	await expect(
		page.getByRole('heading', { level: 1, name: /Find\s+common ground\s+in any community\./ })
	).toBeVisible();
	await expect(page.getByRole('link', { name: 'Log in' }).first()).toHaveAttribute(
		'href',
		'/auth/sign-in'
	);
});

test('serves Better Auth from the SvelteKit hook', async ({ request }) => {
	const response = await request.get('/api/auth/get-session');

	expect(response.status()).toBe(200);
	expect(await response.json()).toBeNull();
});
