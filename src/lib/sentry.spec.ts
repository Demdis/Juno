import { describe, expect, it } from 'vitest';
import { sentryEnabled, shouldDropSentryEvent } from './sentry';

describe('sentryEnabled', () => {
	it('is disabled in the test runtime', () => {
		expect(sentryEnabled).toBe(false);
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
