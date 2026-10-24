import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: 'tests/e2e',
	testMatch: '**/*.e2e.ts',
	globalSetup: './tests/e2e/global-setup.ts',
	fullyParallel: false,
	workers: 1,
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? 2 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: 'http://127.0.0.1:4173',
		trace: 'on-first-retry'
	},
	projects: [
		{
			name: 'chromium',
			use: {
				...devices['Desktop Chrome'],
				launchOptions: {
					args: [
						'--host-resolver-rules=MAP allowed.localhost 127.0.0.1, MAP denied.localhost 127.0.0.1'
					]
				}
			}
		}
	],
	webServer: [
		{
			command:
				process.env.JUNO_E2E_RUNTIME === 'node'
					? 'JUNO_ADAPTER=node node_modules/.bin/vite build && PORT=4173 ORIGIN=http://127.0.0.1:4173 BETTER_AUTH_URL=http://127.0.0.1:4173 BETTER_AUTH_SECRET=test-only-secret-at-least-32-characters DEV_ROUTES_ENABLED=true CONTROL_DATABASE_URL=postgres://juno:juno@127.0.0.1:5432/juno_control ORGANIZATION_DATABASE_URL=postgres://juno:juno@127.0.0.1:5432/juno_organization node build'
					: 'node_modules/.bin/vite build && node_modules/.bin/wrangler dev --port 4173 --var BETTER_AUTH_SECRET:test-only-secret-at-least-32-characters --var BETTER_AUTH_URL:http://127.0.0.1:4173 --var DEV_ROUTES_ENABLED:true',
			url: 'http://127.0.0.1:4173',
			reuseExistingServer: !process.env.CI,
			timeout: 120_000
		},
		{
			command: 'node_modules/.bin/tsx tests/e2e/embed-host-server.ts',
			url: 'http://127.0.0.1:4174/health',
			reuseExistingServer: !process.env.CI,
			timeout: 30_000
		}
	]
});
