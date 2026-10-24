import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { playwright } from '@vitest/browser-playwright';
import { sentrySvelteKit } from '@sentry/sveltekit';
import cloudflare from '@sveltejs/adapter-cloudflare';
import node from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import evlog from 'evlog/vite';
import { sveltePhosphorOptimize } from 'phosphor-svelte/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ command }) => ({
	define: {
		'import.meta.env.JUNO_WORKSPACE_ROOT': JSON.stringify(process.cwd())
	},
	server: {
		allowedHosts: process.env.AMP_ORB ? true : undefined
	},
	optimizeDeps: {
		exclude: ['phosphor-svelte']
	},
	ssr: {
		// Keep Better Auth's nested dependency versions under Node resolution.
		// adapter-node otherwise externalizes root Zod while bundling Better Auth,
		// which can bind its newer validator API to our older application Zod.
		external: process.env.JUNO_ADAPTER === 'node' ? ['better-auth'] : [],
		noExternal: ['phosphor-svelte']
	},
	plugins: [
		evlog({
			service: 'juno',
			pretty: false,
			sourceLocation: 'dev',
			client: {
				console: true,
				transport: { enabled: true, endpoint: '/api/_evlog/ingest' }
			}
		}),
		sentrySvelteKit({
			org: 'demdis',
			project: 'juno',
			authToken: process.env.SENTRY_AUTH_TOKEN,
			adapter: process.env.JUNO_ADAPTER === 'node' ? 'node' : 'cloudflare',
			autoUploadSourceMaps: Boolean(process.env.SENTRY_AUTH_TOKEN)
		}),
		tailwindcss(),
		sveltekit({
			adapter: process.env.JUNO_ADAPTER === 'node' ? node() : cloudflare(),
			paths: { relative: false },
			// OAuth token clients send form bodies without a browser Origin. The hook
			// retains same-origin form protection everywhere except those protocol endpoints.
			csrf: { trustedOrigins: ['*'] },
			version: {
				pollInterval: 30_000,
				...(process.env.JUNO_RELEASE_VERSION ? { name: process.env.JUNO_RELEASE_VERSION } : {})
			},
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
				experimental: { async: true }
			},
			experimental: {
				remoteFunctions: true,
				tracing: { server: true }
			}
		}),
		sveltePhosphorOptimize(),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			emitTsDeclarations: true,
			outputStructure: command === 'serve' ? 'locale-modules' : 'message-modules',
			strategy: ['cookie', 'preferredLanguage', 'baseLocale']
		})
	],
	test: {
		expect: { requireAssertions: true },
		exclude: ['src/**/*.worker.test.ts'],
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**']
				}
			},
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}', 'src/**/*.worker.test.ts']
				}
			}
		]
	}
}));
