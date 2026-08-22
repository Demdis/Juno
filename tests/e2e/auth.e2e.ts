import { expect, test } from '@playwright/test';

test('shows the minimum sign-in form and rejects invalid credentials', async ({ page }) => {
	await page.goto('/auth/sign-in');

	await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
	await page.getByLabel('Email').fill('missing@example.test');
	await page.getByLabel('Password').fill('not-the-password');
	await page.getByRole('button', { name: 'Sign in' }).click();

	await expect(page.getByRole('alert')).toHaveText('Unable to sign in with those credentials.');
	await expect(page.getByLabel('Email')).toHaveValue('missing@example.test');
});

test('validates sign-up password confirmation without creating an account', async ({ page }) => {
	await page.goto('/auth/sign-up');

	await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();
	await page.getByLabel('Name').fill('Example User');
	await page.getByLabel('Email').fill('example@example.test');
	await page.getByLabel('Password', { exact: true }).fill('first-password');
	await page.getByLabel('Confirm password').fill('second-password');
	await page.getByRole('button', { name: 'Create account' }).click();

	await expect(page.getByRole('alert')).toHaveText('Passwords do not match.');
	await expect(page.getByLabel('Email')).toHaveValue('example@example.test');
});

test('sanitizes external authentication return URLs before rendering links', async ({ page }) => {
	await page.goto('/auth/sign-in?redirectTo=https://evil.example/phish');
	await expect(page.getByRole('link', { name: 'Create one' })).toHaveAttribute(
		'href',
		'/auth/sign-up?redirectTo=%2F'
	);

	await page.goto('/auth/sign-up?redirectTo=//evil.example');
	await expect(page.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
		'href',
		'/auth/sign-in?redirectTo=%2Faccount'
	);
});

test('inspects a user and creates an identifiable development session', async ({ page }) => {
	const email = `development-${crypto.randomUUID()}@example.test`;

	await page.goto('/auth/sign-up');
	await page.getByLabel('Name').fill('Development User');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password', { exact: true }).fill('development-password');
	await page.getByLabel('Confirm password').fill('development-password');
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page).toHaveURL(/\/(admin|account(?:\/organizations\/new)?)$/);

	await page.goto('/__dev/users');
	const userCard = page.locator('article').filter({ hasText: email });
	await expect(userCard).toContainText('Development User');
	await userCard.getByRole('button', { name: 'Sign in as user' }).click();
	await expect(page).toHaveURL('/');

	const session = await page.evaluate(async () => {
		const response = await fetch('/api/auth/get-session');
		return response.json() as Promise<{
			user: { email: string };
			session: { userAgent: string | null };
		}>;
	});
	expect(session.user.email).toBe(email);
	expect(session.session.userAgent).toBe('juno-development-login');
});
