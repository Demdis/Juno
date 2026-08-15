import { cloudflareTest } from '@cloudflare/vitest-pool-workers';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		cloudflareTest({
			wrangler: { configPath: './workers/conversation-live/wrangler.jsonc' }
		})
	],
	test: {
		expect: { requireAssertions: true },
		include: ['workers/conversation-live/**/*.worker.test.ts']
	}
});
