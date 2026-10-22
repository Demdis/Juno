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

describe('organization invitation telemetry privacy', () => {
	it('redacts direct paths and nested callbacks throughout envelopes without mutating input or losing legacy report redaction', () => {
		const path = '/account/invitations/synthetic-capability';
		const safe = '/account/invitations/[invitationId]';
		const callback = `/api/auth/verify-email?callbackURL=${encodeURIComponent(`/auth/sign-in?redirectTo=${encodeURIComponent(path)}`)}`;
		const safeCallback = `/api/auth/verify-email?callbackURL=${encodeURIComponent(`/auth/sign-in?redirectTo=${encodeURIComponent(safe)}`)}`;
		const report = '/reports/93e5f465-cff4-4ade-a602-7343781c9f50';
		const input = {
			message: `GET ${path}`,
			transaction: path,
			request: {
				url: `https://example.test${path}`,
				headers: { referer: callback },
				query_string: callback
			},
			breadcrumbs: [{ message: path, data: { url: callback } }],
			exception: {
				values: [{ value: `Failed ${path}`, stacktrace: { frames: [{ filename: callback }] } }]
			},
			spans: [{ description: path, data: { 'url.full': callback } }],
			extra: { legacy: report, unrelated: 'ordinary invitation text' }
		} as unknown as ErrorEvent;
		const before = JSON.stringify(input);
		const result = redactSentryReportLocator(input);
		expect(JSON.stringify(input)).toBe(before);
		expect(result).not.toBe(input);
		expect(result.transaction).toBe(safe);
		expect(result.request?.url).toBe(`https://example.test${safe}`);
		expect(result.request?.headers?.referer).toBe(safeCallback);
		expect(result.request?.query_string).toBe(safeCallback);
		expect(result.breadcrumbs?.[0].message).toBe(safe);
		expect(result.breadcrumbs?.[0].data?.url).toBe(safeCallback);
		expect(result.exception?.values?.[0].value).toBe(`Failed ${safe}`);
		expect(result.exception?.values?.[0].stacktrace?.frames?.[0].filename).toBe(safeCallback);
		expect(result.extra?.legacy).toBe('/reports/[locator]');
		expect(result.extra?.unrelated).toBe('ordinary invitation text');
		expect(JSON.stringify(result)).not.toContain('synthetic-capability');
		expect(redactSentryReportLocator(result)).toEqual(result);
	});
	it('redacts the top-level string site without changing bare capability text', () => {
		const direct = '/account/invitations/synthetic-capability';
		expect(redactSentryReportLocator(direct as unknown as ErrorEvent)).toBe(
			'/account/invitations/[invitationId]'
		);
		expect(redactSentryReportLocator('synthetic-capability' as unknown as ErrorEvent)).toBe(
			'synthetic-capability'
		);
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
