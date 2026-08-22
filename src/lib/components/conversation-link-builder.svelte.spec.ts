import { page, userEvent } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ConversationLinkBuilder from './conversation-link-builder.svelte';

const source = { id: 'source-1', name: 'Daily News', slug: 'daily-news' };

describe('ConversationLinkBuilder', () => {
	it('builds and copies selectable source and channel links', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText },
			configurable: true
		});
		await render(ConversationLinkBuilder, {
			basePath: '/o/demo/c/example',
			mode: { kind: 'select', sources: [source] }
		});

		await userEvent.click(page.getByRole('combobox', { name: 'Source', exact: true }));
		await userEvent.click(page.getByRole('option', { name: 'Daily News' }));
		await userEvent.click(page.getByRole('button', { name: 'Instagram' }));
		await expect
			.element(page.getByRole('textbox', { name: 'Channel', exact: true }))
			.toHaveValue('Instagram');
		await expect
			.element(page.getByLabelText('Link preview'))
			.toHaveValue('/o/demo/c/example?channel=Instagram&source=daily-news');
		await userEvent.click(page.getByRole('button', { name: 'Copy link' }));
		expect(writeText).toHaveBeenCalledWith(
			`${window.location.origin}/o/demo/c/example?channel=Instagram&source=daily-news`
		);
		await expect
			.element(page.getByText('Conversation link copied to the clipboard.'))
			.toBeVisible();
	});

	it('keeps a fixed source non-editable for reuse by ambassador views', async () => {
		await render(ConversationLinkBuilder, {
			basePath: '/o/demo/c/example',
			mode: { kind: 'fixed', source }
		});
		await expect.element(page.getByText('Daily News')).toBeVisible();
		expect(page.getByRole('combobox', { name: 'Source', exact: true }).query()).toBeNull();
		await expect
			.element(page.getByLabelText('Link preview'))
			.toHaveValue('/o/demo/c/example?source=daily-news');
	});
});
