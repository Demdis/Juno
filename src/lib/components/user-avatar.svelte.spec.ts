import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import UserAvatar from './user-avatar.svelte';

describe('UserAvatar', () => {
	it('renders a deterministic fallback when no image is set', async () => {
		const screen = await render(UserAvatar, { seed: 'user-123' });

		expect(screen.container.querySelector('svg')).not.toBeNull();
		expect(screen.container.querySelector('img')).toBeNull();
	});

	it('exposes picture controls only when modifiable', async () => {
		await render(UserAvatar, {
			seed: 'user-123',
			isModifiable: true,
			label: 'Profile picture'
		});

		await expect
			.element(page.getByRole('button', { name: 'Change profile picture' }))
			.toBeVisible();
		await page.getByRole('button', { name: 'Change profile picture' }).click();
		await expect.element(page.getByRole('menuitem', { name: 'Upload new' })).toBeVisible();
		await expect.element(page.getByRole('menuitem', { name: 'Regenerate' })).toBeVisible();
	});
});
