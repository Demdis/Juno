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

	it('handles circular event values without overflowing the stack', () => {
		const event = {
			request: { url: 'https://juno.example/o/demo/c/example' }
		} as unknown as ErrorEvent;
		(event as unknown as Record<string, unknown>).cycle = event;

		const redacted = redactSentryReportLocator(event) as unknown as Record<string, unknown>;

		expect(redacted).not.toBe(event);
		expect(redacted.cycle).toBe('[Circular]');
	});

	it('handles deeply nested event values without overflowing the stack', () => {
		const locator = '93e5f465-cff4-4ade-a602-7343781c9f50';
		const event: Record<string, unknown> = {};
		let source = event;

		for (let depth = 0; depth < 20_000; depth += 1) {
			source.child = {};
			source = source.child as Record<string, unknown>;
		}
		source.url = `/reports/${locator}`;

		const redacted = redactSentryReportLocator(event as unknown as ErrorEvent) as unknown as Record<
			string,
			unknown
		>;
		let result = redacted;
		for (let depth = 0; depth < 20_000; depth += 1) {
			result = result.child as Record<string, unknown>;
		}

		expect(result.url).toBe('/reports/[locator]');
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
