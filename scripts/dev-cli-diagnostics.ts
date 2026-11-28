import {
	accessSync,
	constants,
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	writeFileSync
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { defineCommand } from 'citty';
import { chromium, type Page, type BrowserContext } from 'playwright';
import postgres from 'postgres';
import { resolveLocalUrl } from './dev-cli-sql';

export interface DiagnosticsConfig {
	rootDir: string;
	serverUrl: () => string;
	authFile: string;
	browserStateFile: string;
	browserSessionId: () => string;
}

// Only our own messages may cross a CLI failure boundary. Browser/fetch/SQL errors can
// contain URLs, typed text, cookies, response bodies, or database credentials.
class DiagnosticError extends Error {}

function integer(value: string, name: string, min: number, max: number): number {
	const number = Number(value);
	if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < min || number > max) {
		throw new DiagnosticError(`${name} must be an integer between ${min} and ${max}.`);
	}
	return number;
}

function target(config: DiagnosticsConfig, route = '/'): URL {
	try {
		const base = new URL(config.serverUrl());
		const url = new URL(route, base);
		if (
			!['http:', 'https:'].includes(base.protocol) ||
			base.username ||
			base.password ||
			url.origin !== base.origin ||
			url.username ||
			url.password
		)
			throw new Error();
		return url;
	} catch {
		throw new DiagnosticError(
			'Use an HTTP(S) route on the configured Juno origin; credentials in URLs are not allowed.'
		);
	}
}

type Cookie = Parameters<BrowserContext['addCookies']>[0][number];

function cookies(config: DiagnosticsConfig, url: URL): Cookie[] {
	if (!existsSync(config.authFile)) return [];
	try {
		const state = JSON.parse(readFileSync(config.authFile, 'utf8')) as { cookies: Cookie[] };
		if (!Array.isArray(state.cookies)) throw new Error();
		return state.cookies.filter((cookie) => {
			if (
				typeof cookie.name !== 'string' ||
				typeof cookie.value !== 'string' ||
				!/^[!#$%&'*+.^_`|~\w-]+$/.test(cookie.name) ||
				/[;\r\n]/.test(cookie.value) ||
				typeof cookie.domain !== 'string' ||
				typeof cookie.path !== 'string'
			)
				throw new Error();
			// Saved Juno cookies never grant authentication to a different host.
			return (
				cookie.domain.replace(/^\./, '') === url.hostname &&
				// Like browsers, treat loopback as a secure context: an HTTPS BETTER_AUTH_URL (orb portal)
				// issues `__Secure-` cookies that the CLI still sends to its http://localhost target.
				(!cookie.secure ||
					url.protocol === 'https:' ||
					['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) &&
				(cookie.expires === undefined ||
					cookie.expires === -1 ||
					cookie.expires > Date.now() / 1000)
			);
		});
	} catch {
		throw new DiagnosticError(
			'Saved authentication is unreadable; use ./dev-cli auth login again.'
		);
	}
}

function headers(config: DiagnosticsConfig, url: URL): Record<string, string> {
	const matched = cookies(config, url).filter((cookie) => {
		const path = cookie.path ?? '/';
		return url.pathname === path || url.pathname.startsWith(path.endsWith('/') ? path : `${path}/`);
	});
	return matched.length ? { cookie: matched.map((c) => `${c.name}=${c.value}`).join('; ') } : {};
}

async function boundedText(response: Response, max: number): Promise<string> {
	const reader = response.body?.getReader();
	if (!reader) return '';
	const chunks: Uint8Array[] = [];
	let size = 0;
	let truncated = false;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			chunks.push(value.subarray(0, max - size));
			size += Math.min(value.length, max - size);
			if (size === max) {
				truncated = true;
				break;
			}
		}
	} finally {
		await reader.cancel();
	}
	return Buffer.concat(chunks).toString('utf8') + (truncated ? '\n[response truncated]' : '');
}

async function safe<T>(work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (error) {
		if (error instanceof DiagnosticError) throw error;
		throw new DiagnosticError(
			'Diagnostic failed; inspect ./dev-cli logs or check browser installation and local file permissions. Raw errors are omitted for privacy.'
		);
	}
}

const navigationArgs = {
	url: {
		type: 'string',
		description: 'Canonical same-origin URL (defaults to Juno); redirects are refused',
		alias: 'u'
	},
	path: { type: 'string', description: 'Route to open', alias: 'p' },
	timeout: {
		type: 'string',
		default: '45000',
		description: 'Navigation/hydration timeout in milliseconds (1–120000)'
	}
} as const;

type Navigation = { url?: string; path?: string; timeout: string };

function navigation(config: DiagnosticsConfig, args: Navigation): { url: URL; timeout: number } {
	if (args.url && args.path) throw new DiagnosticError('Choose --url or --path, not both.');
	return {
		url: target(config, args.url ?? args.path),
		timeout: integer(args.timeout, '--timeout', 1, 120_000)
	};
}

async function withPage<T>(
	config: DiagnosticsConfig,
	url: URL,
	timeout: number,
	work: (page: Page, open: () => Promise<void>) => Promise<T>,
	viewport = { width: 1280, height: 720 },
	authenticated = true
): Promise<T> {
	const browser = await chromium.launch({
		executablePath: chromium.executablePath(),
		headless: true,
		timeout: 10_000
	});
	try {
		const context = await browser.newContext({
			viewport,
			deviceScaleFactor: 2,
			serviceWorkers: 'block'
		});
		// Fulfilled documents have no network address space in Chromium. Explicitly
		// allow this origin's local connections so Vite's websocket still works.
		await context.grantPermissions(['local-network-access'], { origin: url.origin });
		if (authenticated)
			await context.addCookies(
				cookies(config, url).map((c) => ({ ...c, domain: url.hostname, expires: c.expires ?? -1 }))
			);
		// Cookies are host-scoped, not port-scoped. Do not leak them to another
		// port through redirects, subresources, or an explicitly executed action.
		// Playwright only routes the first request in a redirect chain. Fetch once
		// without redirects and reject redirects before Chromium can follow them.
		// Use canonical routes for these one-shot diagnostics.
		await context.route('**/*', async (route) => {
			const requestUrl = new URL(route.request().url());
			if (requestUrl.origin !== url.origin && requestUrl.hostname === url.hostname)
				return route.abort('blockedbyclient');
			try {
				const response = await route.fetch({ maxRedirects: 0, maxRetries: 0, timeout });
				try {
					if ([301, 302, 303, 307, 308].includes(response.status()))
						return await route.abort('blockedbyclient');
					await route.fulfill({ response });
				} finally {
					await response.dispose();
				}
			} catch {
				// Closing an owned browser also cancels its outstanding requests.
				await route.abort('failed').catch(() => {});
			}
		});
		const page = await context.newPage();
		page.setDefaultTimeout(timeout);
		const open = async () => {
			const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout });
			if (!response?.ok())
				throw new DiagnosticError(
					`Browser navigation failed (HTTP ${response?.status() ?? 'unavailable'}).`
				);
			if (new URL(page.url()).origin !== url.origin)
				throw new DiagnosticError('Browser navigation left the configured Juno origin.');
			if (response.headers()['content-type']?.includes('text/html')) {
				await page.locator('html[data-hydrated="true"]').waitFor({ state: 'attached', timeout });
			}
		};
		return await work(page, open);
	} finally {
		await browser.close();
	}
}

async function executeAction(page: Page, action: string, timeout: number): Promise<void> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		await Promise.race([
			page.evaluate(action),
			new Promise<never>((_, reject) => {
				timer = setTimeout(
					() => reject(new DiagnosticError('Explicit browser action timed out.')),
					timeout
				);
			})
		]);
	} finally {
		clearTimeout(timer);
	}
}

function outputFile(config: DiagnosticsConfig, path: string): string {
	const file = resolve(config.rootDir, path);
	mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
	return file;
}

function screenshotFile(config: DiagnosticsConfig, output?: string): string {
	return outputFile(config, output ?? `.dev/screenshots/${Date.now()}-${crypto.randomUUID()}.png`);
}

function captureConsole(page: Page, level: string): string[] {
	const lines: string[] = [];
	let size = 0;
	const add = (kind: string, text: string) => {
		if (kind === 'warning') kind = 'warn';
		if ((level !== 'all' && level !== kind) || size >= 1024 * 1024) return;
		const line = JSON.stringify({
			timestamp: new Date().toISOString(),
			level: kind,
			text: text.slice(0, 16_384)
		});
		if (size + Buffer.byteLength(line) > 1024 * 1024) return;
		size += Buffer.byteLength(line);
		lines.push(line);
	};
	page.on('console', (msg) => add(msg.type(), msg.text()));
	page.on('pageerror', (error) => add('error', error.message));
	return lines;
}

function saveConsole(
	config: DiagnosticsConfig,
	lines: string[],
	output?: string,
	append = false
): void {
	const file = outputFile(config, output ?? '.dev/console.log');
	writeFileSync(file, lines.length ? `${lines.join('\n')}\n` : '', {
		mode: 0o600,
		flag: append ? 'a' : 'w'
	});
	console.log(
		`Saved ${lines.length} console entries (up to 1 MiB) to ${file}. Console output can contain private data.`
	);
}

/** Independent one-shot browsers: these commands never attach to or close agent-browser. */
export function createDiagnosticsCommands(config: DiagnosticsConfig) {
	const info = defineCommand({
		meta: {
			name: 'info',
			description: 'Show safe Juno CLI configuration (never credential contents)'
		},
		async run() {
			await safe(async () => {
				let browserSession = 'unavailable';
				try {
					browserSession = config.browserSessionId();
				} catch {
					/* Optional for info. */
				}
				console.log(
					JSON.stringify(
						{
							rootDir: config.rootDir,
							serverOrigin: target(config).origin,
							browserSession,
							authSaved: existsSync(config.authFile),
							browserStateSaved: existsSync(config.browserStateFile),
							health: './dev-cli doctor'
						},
						null,
						2
					)
				);
			});
		}
	});

	const screenshot = defineCommand({
		meta: {
			name: 'screenshot',
			description:
				'Capture a hydrated Juno page. Screenshots may contain private data; review before sharing.'
		},
		args: {
			...navigationArgs,
			list: {
				type: 'boolean',
				alias: 'l',
				description: 'List captures under .dev/screenshots without opening a browser'
			},
			width: { type: 'string', default: '1280', description: 'Viewport width in CSS pixels' },
			height: { type: 'string', default: '720', description: 'Viewport height in CSS pixels' },
			full: {
				type: 'boolean',
				alias: 'fullPage',
				description: 'Capture the full page rather than the viewport'
			},
			selector: { type: 'string', alias: 's', description: 'Capture only this CSS selector' },
			output: {
				type: 'string',
				alias: 'o',
				description: 'Image file (default .dev/screenshots/<unique>.png)'
			},
			wait: {
				type: 'string',
				default: '0',
				description: 'Optional additional delay after hydration, milliseconds'
			}
		},
		async run({ args }) {
			await safe(async () => {
				if (args.list) {
					const dir = join(config.rootDir, '.dev/screenshots');
					const files = existsSync(dir)
						? readdirSync(dir)
								.filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
								.sort()
						: [];
					console.log(
						files.length ? files.map((f) => join(dir, f)).join('\n') : 'No screenshots found.'
					);
					return;
				}
				const { url, timeout } = navigation(config, args);
				const viewport = {
					width: integer(args.width, '--width', 1, 8192),
					height: integer(args.height, '--height', 1, 8192)
				};
				const wait = integer(args.wait, '--wait', 0, 60_000);
				await withPage(
					config,
					url,
					timeout,
					async (page, open) => {
						await open();
						if (wait) await page.waitForTimeout(wait);
						const path = screenshotFile(config, args.output);
						if (args.selector) await page.locator(args.selector).screenshot({ path });
						else await page.screenshot({ path, fullPage: args.full });
						console.log(`Screenshot saved to ${path}. Review private content before sharing.`);
					},
					viewport
				);
			});
		}
	});

	const consoleCommand = defineCommand({
		meta: {
			name: 'console',
			description:
				'Capture browser console as NDJSON. Console text may contain private data; review before sharing.'
		},
		args: {
			...navigationArgs,
			duration: {
				type: 'string',
				alias: 'd',
				default: '5',
				description: 'Capture duration after hydration, seconds (0–300)'
			},
			level: {
				type: 'string',
				alias: 'filter',
				default: 'all',
				description: 'Exact console level: all, log, info, debug, warn, error, trace'
			},
			output: {
				type: 'string',
				alias: 'o',
				description: 'Output NDJSON file (default .dev/console.log)'
			},
			append: { type: 'boolean', alias: 'a', description: 'Append instead of overwrite' },
			action: {
				type: 'string',
				description: 'Explicit JavaScript to execute after hydration; may mutate application state'
			}
		},
		async run({ args }) {
			await safe(async () => {
				const { url, timeout } = navigation(config, args);
				const duration = integer(args.duration, '--duration', 0, 300);
				if (!['all', 'log', 'info', 'debug', 'warn', 'error', 'trace'].includes(args.level))
					throw new DiagnosticError('Unsupported console --level.');
				await withPage(config, url, timeout, async (page, open) => {
					const lines = captureConsole(page, args.level);
					await open();
					if (args.action) await executeAction(page, args.action, timeout);
					await page.waitForTimeout(duration * 1000);
					saveConsole(config, lines, args.output, args.append);
				});
			});
		}
	});

	const interact = defineCommand({
		meta: {
			name: 'interact',
			description:
				'Explicit one-shot click/fill/action, then optional capture. Actions may mutate state; captures may be private.'
		},
		args: {
			...navigationArgs,
			click: { type: 'string', alias: 'c', description: 'Click this CSS selector once' },
			type: {
				type: 'string',
				alias: 't',
				description: 'Fill an input: selector:text (split on first colon)'
			},
			action: {
				type: 'string',
				description: 'Explicit JavaScript to execute after click/fill; never evaluated implicitly'
			},
			wait: {
				type: 'string',
				alias: 'w',
				default: '1000',
				description: 'Milliseconds to observe after actions (0–60000)'
			},
			screenshot: { type: 'boolean', alias: 's', description: 'Capture the resulting page' },
			output: {
				type: 'string',
				alias: 'o',
				description: 'Screenshot path (requires --screenshot)'
			},
			console: {
				type: 'boolean',
				description: 'Save console output to .dev/console.log, not stdout'
			}
		},
		async run({ args }) {
			await safe(async () => {
				const { url, timeout } = navigation(config, args);
				const wait = integer(args.wait, '--wait', 0, 60_000);
				if (!args.click && !args.type && !args.action && !args.screenshot && !args.console)
					throw new DiagnosticError(
						'Choose an explicit --click, --type, --action, --screenshot, or --console operation.'
					);
				if (args.output && !args.screenshot)
					throw new DiagnosticError('--output requires --screenshot.');
				const separator = args.type?.indexOf(':') ?? -1;
				if (args.type !== undefined && separator < 1)
					throw new DiagnosticError('--type must be selector:text.');
				await withPage(config, url, timeout, async (page, open) => {
					const lines = args.console ? captureConsole(page, 'all') : [];
					await open();
					if (args.click) await page.locator(args.click).click();
					if (args.type)
						await page.locator(args.type.slice(0, separator)).fill(args.type.slice(separator + 1));
					if (args.action) await executeAction(page, args.action, timeout);
					if (wait) await page.waitForTimeout(wait);
					if (args.screenshot) {
						const path = screenshotFile(config, args.output);
						await page.screenshot({ path });
						console.log(`Screenshot saved to ${path}. Review private content before sharing.`);
					}
					if (args.console) saveConsole(config, lines);
					console.log('Interaction completed.');
				});
			});
		}
	});

	const testRoute = defineCommand({
		meta: {
			name: 'test-route',
			description:
				'Send one real HTTP request on the Juno origin; no redirects or automatic retries. Mutating methods may change data.'
		},
		args: {
			route: { type: 'positional', required: true, description: 'Route or same-origin URL' },
			method: { type: 'string', alias: 'm', default: 'GET', description: 'HTTP method' },
			data: {
				type: 'string',
				alias: 'd',
				description: 'Request body, sent unchanged with application/json content type'
			},
			'show-response': {
				type: 'boolean',
				alias: 'showResponse',
				description: 'Explicitly print response body, which may contain private data'
			},
			'max-response': {
				type: 'string',
				default: '4096',
				description: 'Maximum response bytes to print (1–65536)'
			},
			timeout: navigationArgs.timeout,
			screenshot: {
				type: 'boolean',
				alias: 's',
				description: 'Capture HTML using a separate GET; only allowed for GET probes'
			}
		},
		async run({ args }) {
			await safe(async () => {
				const url = target(config, args.route);
				const method = args.method.toUpperCase();
				if (!/^[A-Z]+$/.test(method)) throw new DiagnosticError('Invalid HTTP method.');
				if (args.data !== undefined && ['GET', 'HEAD'].includes(method))
					throw new DiagnosticError('GET and HEAD cannot have a request body.');
				if (args.screenshot && method !== 'GET')
					throw new DiagnosticError(
						'--screenshot requires GET; mutations are never replayed in a browser.'
					);
				const timeout = integer(args.timeout, '--timeout', 1, 120_000);
				const max = integer(args['max-response'], '--max-response', 1, 65_536);
				const response = await fetch(url, {
					method,
					redirect: 'manual',
					signal: AbortSignal.timeout(timeout),
					headers: {
						...headers(config, url),
						...(args.data !== undefined
							? { 'content-type': 'application/json', origin: url.origin }
							: {})
					},
					body: args.data
				});
				console.log(`HTTP ${response.status}`);
				if (args['show-response']) console.log(await boundedText(response, max));
				else await response.body?.cancel();
				if (!response.ok)
					throw new DiagnosticError(
						`Route probe failed (HTTP ${response.status}); redirects are not followed.`
					);
				if (args.screenshot && response.headers.get('content-type')?.includes('text/html')) {
					await withPage(config, url, timeout, async (page, open) => {
						await open();
						const path = screenshotFile(config);
						await page.screenshot({ path });
						console.log(`Screenshot saved to ${path}. Review private content before sharing.`);
					});
				}
			});
		}
	});

	const doctor = defineCommand({
		meta: {
			name: 'doctor',
			description:
				'Read-only HTTP, hydration, auth, browser, logs and local Postgres diagnostics; no Hatchet requirement'
		},
		args: {
			json: { type: 'boolean', description: 'Print a secret-free JSON report' },
			render: {
				type: 'boolean',
				default: true,
				description: 'Render /auth/sign-in in independent Chromium (--no-render to skip)'
			}
		},
		async run({ args }) {
			await safe(async () => {
				const checks: { id: string; status: 'PASS' | 'WARN' | 'FAIL' | 'SKIP'; message: string }[] =
					[];
				const check = async (id: string, work: () => Promise<string>, failure: string) => {
					try {
						checks.push({ id, status: 'PASS', message: await work() });
					} catch {
						checks.push({ id, status: 'FAIL', message: failure });
					}
				};
				const url = target(config, '/auth/sign-in');
				await check(
					'http',
					async () => {
						const response = await fetch(url, {
							redirect: 'manual',
							signal: AbortSignal.timeout(45_000)
						});
						await response.body?.cancel();
						if (!response.ok) throw new Error();
						return `GET /auth/sign-in returned HTTP ${response.status}.`;
					},
					'HTTP page check failed within the 45 s cold-compile budget; inspect ./dev-cli logs before restarting anything.'
				);
				await check(
					'browser',
					async () => {
						accessSync(chromium.executablePath(), constants.X_OK);
						config.browserSessionId();
						return 'Playwright Chromium is executable and agent-browser worktree session resolves.';
					},
					'Browser unavailable; install Playwright Chromium and check agent-browser.'
				);
				if (!args.render || checks[0].status !== 'PASS')
					checks.push({
						id: 'render',
						status: 'SKIP',
						message: !args.render ? 'Disabled by --no-render.' : 'HTTP page check must pass first.'
					});
				else
					await check(
						'render',
						async () => {
							await withPage(
								config,
								url,
								45_000,
								async (page, open) => {
									let errors = 0;
									page.on('pageerror', () => errors++);
									page.on('console', (msg) => {
										if (
											msg.type() === 'error' ||
											/hydration_mismatch|failed to hydrate/i.test(msg.text())
										)
											errors++;
									});
									await open();
									if (errors || !(await page.locator('body').innerText()).trim()) throw new Error();
								},
								undefined,
								false
							);
							return 'Page rendered and html[data-hydrated=true] appeared, with no browser errors.';
						},
						'Browser render/hydration failed or client errors occurred; inspect ./dev-cli logs.'
					);
				if (!existsSync(config.authFile))
					checks.push({
						id: 'auth',
						status: 'WARN',
						message: 'No saved authentication; use ./dev-cli auth login for protected routes.'
					});
				else
					await check(
						'auth',
						async () => {
							const sessionUrl = target(config, '/__dev/auth/session');
							const response = await fetch(sessionUrl, {
								headers: headers(config, sessionUrl),
								redirect: 'manual',
								signal: AbortSignal.timeout(10_000)
							});
							if (!response.ok) {
								await response.body?.cancel();
								throw new Error();
							}
							const session = JSON.parse(await boundedText(response, 65_536)) as {
								user?: { id?: string };
								session?: { expiresAt?: string };
							} | null;
							if (
								!session?.user?.id ||
								!session.session?.expiresAt ||
								Date.parse(session.session.expiresAt) <= Date.now() ||
								!Number.isFinite(Date.parse(session.session.expiresAt))
							)
								throw new Error();
							return 'Saved Better Auth session verified live (identity and cookies omitted).';
						},
						'Saved session could not be verified; check /__dev/auth/session and DEV_ROUTES_ENABLED before logging in again.'
					);
				await check(
					'logs',
					async () => {
						accessSync(join(config.rootDir, '.dev/logs.ndjson'), constants.R_OK);
						return 'Unified log is readable; use ./dev-cli logs for details.';
					},
					'Unified log is unavailable; start Juno through its normal development launcher.'
				);
				for (const database of ['control', 'organization'] as const) {
					await check(
						`sql-${database}`,
						async () => {
							const { url: databaseUrl } = resolveLocalUrl({ rootDir: config.rootDir, database });
							if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(databaseUrl).hostname))
								throw new Error();
							const sql = postgres(databaseUrl, {
								max: 1,
								prepare: false,
								connect_timeout: 5,
								idle_timeout: 1,
								connection: {
									application_name: 'juno-dev-cli-doctor',
									statement_timeout: 5000,
									default_transaction_read_only: true
								}
							});
							try {
								await sql`SELECT 1`;
							} finally {
								await sql.end({ timeout: 1 });
							}
							return 'Read-only SELECT 1 succeeded using the existing local SQL configuration boundary.';
						},
						'Local Postgres SELECT 1 failed; check database setup/configuration. Remote databases are not probed.'
					);
				}
				const ok = !checks.some((c) => c.status === 'FAIL');
				if (args.json) console.log(JSON.stringify({ version: 1, ok, checks }, null, 2));
				else for (const c of checks) console.log(`${c.status.padEnd(4)} ${c.id}: ${c.message}`);
				if (!ok) process.exitCode = 1;
			});
		}
	});

	return { info, doctor, screenshot, console: consoleCommand, interact, 'test-route': testRoute };
}
