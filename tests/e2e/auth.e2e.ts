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

test('opens the app after development login and signs out from the account menu', async ({
	page,
	context,
	request
}) => {
	const email = `development-${crypto.randomUUID()}@example.test`;

	await page.goto('/auth/sign-up');
	await page.getByLabel('Name').fill('Development User');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password', { exact: true }).fill('development-password');
	await page.getByLabel('Confirm password').fill('development-password');
	await Promise.all([
		page.waitForResponse(
			(response) =>
				new URL(response.url()).pathname === '/auth/sign-up' &&
				response.request().method() === 'POST'
		),
		page.getByRole('button', { name: /^Create (administrator )?account$/ }).click()
	]);

	await page.goto('/__dev/users');
	const userCard = page.locator('article').filter({ hasText: email });
	await expect(userCard).toContainText('Development User');
	await userCard.getByRole('button', { name: 'Sign in as user' }).click();
	await expect(page).toHaveURL('/account');

	const session = await page.evaluate(async () => {
		const response = await fetch('/api/auth/get-session');
		return response.json() as Promise<{
			user: { email: string };
			session: { userAgent: string | null };
		}>;
	});
	expect(session.user.email).toBe(email);
	expect(session.session.userAgent).toBe('juno-development-login');

	const previousCookies = (await context.cookies())
		.map(({ name, value }) => `${name}=${value}`)
		.join('; ');
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: `Development User ${email}` }).click();
	await page.getByRole('menuitem', { name: 'Sign out', exact: true }).click();
	await expect(page).toHaveURL('/auth/sign-in');
	expect(await (await page.request.get('/api/auth/get-session')).json()).toBeNull();
	expect(
		await (
			await request.get('/api/auth/get-session', { headers: { cookie: previousCookies } })
		).json()
	).toBeNull();

	await page.goto('/auth/sign-in?redirectTo=%2Faccount%2Fsettings');
	await page.getByRole('link', { name: 'Development users (no password)' }).click();
	await expect(page).toHaveURL('/__dev/users?redirectTo=%2Faccount%2Fsettings');
	await page
		.locator('article')
		.filter({ hasText: email })
		.getByRole('button', { name: 'Sign in as user' })
		.click();
	await expect(page).toHaveURL('/account/settings');
});
