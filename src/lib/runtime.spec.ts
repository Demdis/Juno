import { describe, expect, it } from 'vitest';
import { runtimeLabel } from './runtime';

describe('runtimeLabel', () => {
	it('describes the active runtime', () => {
		expect(runtimeLabel('Cloudflare Workers')).toBe('Running on Cloudflare Workers');
	});
});
