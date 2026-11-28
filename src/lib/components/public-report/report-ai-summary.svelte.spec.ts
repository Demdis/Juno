import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ReportAiSummary from './report-ai-summary.svelte';

const encoder = new TextEncoder();

afterEach(() => vi.unstubAllGlobals());

describe('ReportAiSummary', () => {
	it('reads raw streamed text and renders it as Markdown', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				Promise.resolve(
					new Response(
						new ReadableStream({
							start(controller) {
								controller.enqueue(encoder.encode('## Shared '));
								controller.enqueue(encoder.encode('ground\n\n**Most participants** agreed.'));
								controller.close();
							}
						})
					)
				)
			)
		);

		await render(ReportAiSummary, { url: '/summary' });
		expect(fetch).not.toHaveBeenCalled();

		await page.getByRole('button', { name: 'Generate AI summary' }).click();
		await expect.element(page.getByRole('heading', { name: 'Shared ground' })).toBeVisible();
		await expect.element(page.getByText('Most participants')).toBeVisible();
		expect(fetch).toHaveBeenCalledWith(
			'/summary',
			expect.objectContaining({ signal: expect.anything() })
		);
	});

	it('discards a partial response when the provider stream fails', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				Promise.resolve(
					new Response(
						new ReadableStream({
							start(controller) {
								controller.enqueue(encoder.encode('Incomplete provider response'));
								controller.error(new Error('Provider stream failed'));
							}
						})
					)
				)
			)
		);

		await render(ReportAiSummary, { url: '/summary' });
		await page.getByRole('button', { name: 'Generate AI summary' }).click();

		await expect.element(page.getByRole('alert')).toBeVisible();
		expect(document.body.textContent).not.toContain('Incomplete provider response');
	});

	it('shows the provider error from a failed request', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				Promise.resolve(
					new Response(JSON.stringify({ message: 'OPENROUTER_API_KEY is not configured.' }), {
						status: 500,
						headers: { 'content-type': 'application/json' }
					})
				)
			)
		);

		await render(ReportAiSummary, { url: '/summary' });
		await page.getByRole('button', { name: 'Generate AI summary' }).click();

		await expect.element(page.getByRole('alert')).toBeVisible();
		await expect.element(page.getByText('OPENROUTER_API_KEY is not configured.')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Try again' })).toBeVisible();
	});

	it('treats an empty completed stream as an error', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Promise.resolve(new Response('', { status: 200 })))
		);

		await render(ReportAiSummary, { url: '/summary' });
		await page.getByRole('button', { name: 'Generate AI summary' }).click();

		await expect.element(page.getByRole('alert')).toBeVisible();
		await expect.element(page.getByText('The provider returned an empty summary.')).toBeVisible();
	});
});
