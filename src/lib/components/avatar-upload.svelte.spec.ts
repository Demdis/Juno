import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AvatarUpload from './avatar-upload.svelte';

describe('AvatarUpload', () => {
	it('can regenerate a fallback without generated image URLs', async () => {
		await render(AvatarUpload, {
			label: 'Profile picture',
			fallback: 'AL',
			allowRegenerate: true
		});

		await expect.element(page.getByText('AL')).toBeVisible();
		await page.getByRole('button', { name: 'Change profile picture' }).click();
		await expect.element(page.getByRole('menuitem', { name: 'Regenerate' })).toBeVisible();
		await expect.element(page.getByRole('menuitem', { name: 'Upload new' })).toBeVisible();
	});

	it('supports caller-provided generation and deletion', async () => {
		await render(AvatarUpload, {
			label: 'Organization logo',
			fallback: 'JU',
			generatedImages: [
				{
					url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
					alt: 'Generated logo'
				}
			]
		});

		await expect.element(page.getByText('JU')).toBeVisible();
		await page.getByRole('button', { name: 'Change organization logo' }).click();
		await page.getByRole('menuitem', { name: 'Regenerate' }).click();
		await page.getByRole('button', { name: 'Change organization logo' }).click();
		await page.getByRole('menuitem', { name: 'Delete' }).click();
		await expect.element(page.getByText('JU')).toBeVisible();
	});
});
