import { describe, expect, it } from 'vitest';

describe('Cloudflare runtime', () => {
	it('provides Web Platform cryptography in workerd', async () => {
		const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('juno'));

		expect(digest.byteLength).toBe(32);
	});
});
