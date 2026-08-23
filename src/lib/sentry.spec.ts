import type { ErrorEvent } from '@sentry/sveltekit';
import { describe, expect, it } from 'vitest';
import { redactSentryReportLocator, sentryEnabled, shouldDropSentryEvent } from './sentry';

describe('sentryEnabled', () => {
	it('is disabled in the test runtime', () => {
		expect(sentryEnabled).toBe(false);
	});
});

describe('redactSentryReportLocator', () => {
	it('removes report locators from request and transaction telemetry', () => {
		const locator = '93e5f465-cff4-4ade-a602-7343781c9f50';
		const event = redactSentryReportLocator({
			transaction: `/o/demo/c/example/reports/${locator}`,
			request: { url: `https://juno.example/o/demo/c/example/reports/${locator}` },
			breadcrumbs: [
				{ message: `Opened /reports/${locator}`, data: { url: `/reports/${locator}` } }
			],
			spans: [
				{
					description: `GET /reports/${locator}`,
					data: { 'url.full': `https://juno.example/reports/${locator}` }
				}
			]
		} as unknown as ErrorEvent);

		expect(JSON.stringify(event)).not.toContain(locator);
		expect(event.request?.url).toContain('/reports/[locator]');
	});
});

describe('shouldDropSentryEvent', () => {
	it('drops client HTTP errors', () => {
		expect(shouldDropSentryEvent({ message: 'Unauthorized', status: 401 })).toBe(true);
		expect(shouldDropSentryEvent(new Error('boom'), 404)).toBe(true);
	});

	it('drops unmatched route 404s', () => {
		expect(shouldDropSentryEvent(new Error('Not found: /apple-touch-icon.png'))).toBe(true);
	});

	it('keeps unexpected failures', () => {
		expect(shouldDropSentryEvent(new Error('Failed query: select 1'))).toBe(false);
	});
});
