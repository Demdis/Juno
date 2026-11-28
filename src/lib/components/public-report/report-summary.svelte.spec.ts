import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { publicReportFixture } from '$lib/dev/component-playground/fixtures/public-report';
import ReportSummary from './report-summary.svelte';

describe('ReportSummary', () => {
	it('renders the configured Markdown header and the start date for an open discussion', async () => {
		await render(ReportSummary, {
			title: 'A public discussion',
			headerMarkdown: '**Welcome** to the report.',
			report: publicReportFixture,
			language: 'en'
		});

		await expect.element(page.getByText('Welcome')).toBeVisible();
		await expect.element(page.getByText('Discussion started:')).toBeVisible();
	});

	it('shows the closing date for a closed discussion', async () => {
		await render(ReportSummary, {
			title: 'A closed discussion',
			report: {
				...publicReportFixture,
				summary: {
					...publicReportFixture.summary,
					closedAt: '2026-08-21T12:00:00.000Z'
				}
			},
			language: 'en'
		});

		await expect.element(page.getByText('Discussion closed:')).toBeVisible();
		await expect.element(page.getByText('August 21, 2026')).toBeVisible();
	});
});
