import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import MarkdownRenderer from './markdown-renderer.svelte';

describe('Markdown renderer safety', () => {
	it.each([
		'<iframe srcdoc="<script>window.__markdownExecuted = true</script>"></iframe>',
		'<script>window.__markdownExecuted = true</script>',
		'<img src="missing" onerror="window.__markdownExecuted = true">',
		'<form action="https://example.com"><input name="password"></form>'
	])('does not mount executable raw HTML: %s', async (payload) => {
		const { container } = await render(MarkdownRenderer, {
			markdown: `**Safe formatting**\n\n${payload}`
		});
		await expect.element(page.getByText('Safe formatting', { exact: true })).toBeVisible();
		expect(container.querySelector('iframe, script, form, input, img')).toBeNull();
		expect(container.querySelector('[onerror], [srcdoc]')).toBeNull();
		expect(container.querySelector('strong')?.textContent).toBe('Safe formatting');
	});
});
