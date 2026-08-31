import { describe, expect, it } from 'vitest';
import { EMBED_LOADER_SOURCE } from '$lib/embed/loader';
import { GET } from './+server';

describe('GET /embed/v1.js', () => {
	it('serves the deterministic standalone loader with immutable JavaScript headers', async () => {
		const response = await GET({} as Parameters<typeof GET>[0]);
		expect(await response.text()).toBe(EMBED_LOADER_SOURCE);
		expect(response.headers.get('content-type')).toBe('text/javascript; charset=utf-8');
		expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
		expect(response.headers.get('x-content-type-options')).toBe('nosniff');
	});
});
