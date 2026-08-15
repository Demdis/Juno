import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import AvatarUpload from './avatar-upload.svelte';

describe('AvatarUpload', () => {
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
