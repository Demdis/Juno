import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { defineCommand, runMain } from 'citty';
import { componentPlaygroundPath, defaultScreenshotPath } from './dev-cli-components';
import { joinSqlQuery, parseSqlDatabase, resolveSqlTarget, runSqlCommand } from './dev-cli-sql';

interface AuthCookie {
	name: string;
	value: string;
	domain: string;
	path: string;
	expires?: number;
	httpOnly: boolean;
	secure: boolean;
	sameSite: 'Strict' | 'Lax' | 'None';
}

interface AuthState {
	cookies: AuthCookie[];
	createdAt: string;
}

const rootDir = resolve(import.meta.dirname, '..');
const devDir = join(rootDir, '.dev');
const authFile = join(devDir, 'auth.json');
const browserStateFile = join(devDir, 'agent-browser-state.json');
const configFile = join(devDir, 'config.json');

function serverUrl(): string {
	if (process.env.JUNO_URL) return process.env.JUNO_URL.replace(/\/$/, '');
	if (existsSync(configFile)) {
		try {
			const { port } = JSON.parse(readFileSync(configFile, 'utf8')) as { port?: number };
			if (Number.isInteger(port) && Number(port) > 0 && Number(port) <= 65_535) {
				return `http://localhost:${port}`;
			}
		} catch {
			// Use the default when the local server record is incomplete.
		}
	}
	return 'http://localhost:5173';
}

function loadAuth(): AuthState | null {
	if (!existsSync(authFile)) return null;
	try {
		return JSON.parse(readFileSync(authFile, 'utf8')) as AuthState;
	} catch {
		return null;
	}
}

function cookieHeader(cookies: AuthCookie[]): string {
	return cookies.map(({ name, value }) => `${name}=${value}`).join('; ');
}

function splitSetCookie(value: string): string[] {
	return value.split(/,(?=\s*[^;,=\s]+=[^;,]*)/).map((part) => part.trim());
}

function parseSetCookie(header: string): AuthCookie {
	const parts = header.split(';').map((part) => part.trim());
	const separator = parts[0].indexOf('=');
	if (separator <= 0) throw new Error('Development login returned an invalid cookie.');
	const attributes = new Map<string, string>();
	const flags = new Set<string>();
	for (const part of parts.slice(1)) {
		const index = part.indexOf('=');
		if (index === -1) flags.add(part.toLowerCase());
		else attributes.set(part.slice(0, index).toLowerCase(), part.slice(index + 1));
	}
	const sameSiteValue = attributes.get('samesite')?.toLowerCase();
	const maxAge = attributes.get('max-age');
	const expiresValue = attributes.get('expires');
	let expires: number | undefined;
	if (maxAge && Number.isFinite(Number(maxAge))) {
		expires = Math.floor(Date.now() / 1000) + Number(maxAge);
	} else if (expiresValue) {
		const parsed = Date.parse(expiresValue);
		if (!Number.isNaN(parsed)) expires = Math.floor(parsed / 1000);
	}
	return {
		name: parts[0].slice(0, separator),
		value: parts[0].slice(separator + 1),
		domain: attributes.get('domain')?.replace(/^\./, '') ?? new URL(serverUrl()).hostname,
		path: attributes.get('path') ?? '/',
		...(expires === undefined ? {} : { expires }),
		httpOnly: flags.has('httponly'),
		secure: flags.has('secure'),
		sameSite: sameSiteValue === 'strict' ? 'Strict' : sameSiteValue === 'none' ? 'None' : 'Lax'
	};
}

async function responseError(response: Response): Promise<Error> {
	let detail = response.statusText;
	try {
		const body = (await response.json()) as { message?: string };
		detail = body.message ?? detail;
	} catch {
		// Keep the status text for non-JSON responses.
	}
	return new Error(`${response.status} ${detail}`);
}

async function verifySession(cookies: AuthCookie[]) {
	const response = await fetch(`${serverUrl()}/api/auth/get-session`, {
		headers: { cookie: cookieHeader(cookies) },
		signal: AbortSignal.timeout(10_000)
	});
	if (!response.ok) throw await responseError(response);
	const value = (await response.json()) as {
		user?: { id?: string; email?: string };
		session?: { expiresAt?: string | Date; userAgent?: string | null };
	} | null;
	if (value === null) throw new Error('Not authenticated.');
	if (!value.user?.id || !value.user.email || !value.session?.expiresAt) {
		throw new Error('Session verification returned an invalid response.');
	}
	return {
		user: { id: value.user.id, email: value.user.email },
		session: {
			expiresAt: new Date(value.session.expiresAt).toISOString(),
			developmentLogin: value.session.userAgent === 'juno-development-login'
		}
	};
}

async function revoke(cookies: AuthCookie[]): Promise<void> {
	const response = await fetch(`${serverUrl()}/api/auth/sign-out`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			cookie: cookieHeader(cookies),
			origin: serverUrl()
		},
		body: '{}',
		signal: AbortSignal.timeout(10_000)
	});
	if (!response.ok) throw await responseError(response);
}

function browserSessionId(): string {
	const result = spawnSync(
		'agent-browser',
		['session', 'id', '--scope', 'worktree', '--prefix', 'juno'],
		{ cwd: rootDir, encoding: 'utf8', timeout: 5_000 }
	);
	if (result.error) throw result.error;
	if (result.status !== 0) throw new Error(result.stderr.trim() || 'agent-browser session failed.');
	const id = result.stdout.trim();
	if (!/^juno-[a-z0-9]+$/.test(id))
		throw new Error('agent-browser returned an invalid session ID.');
	return id;
}

function resetBrowser(): void {
	const id = browserSessionId();
	const info = spawnSync('agent-browser', ['--session', id, 'session', 'info', '--json'], {
		cwd: rootDir,
		encoding: 'utf8',
		timeout: 5_000
	});
	if (info.status !== 0) return;
	const active = (JSON.parse(info.stdout) as { data?: { active?: boolean } }).data?.active;
	if (!active) return;
	for (const args of [
		['storage', 'local', 'clear'],
		['storage', 'session', 'clear'],
		['cookies', 'clear'],
		['close']
	]) {
		const result = spawnSync('agent-browser', ['--session', id, ...args], {
			cwd: rootDir,
			stdio: 'ignore',
			timeout: 10_000
		});
		if (result.status !== 0) throw new Error(`Unable to reset agent-browser (${args.join(' ')}).`);
	}
}

function saveAuth(auth: AuthState): void {
	mkdirSync(devDir, { recursive: true, mode: 0o700 });
	const suffix = `${process.pid}.${crypto.randomUUID()}.tmp`;
	const authTemp = `${authFile}.${suffix}`;
	const browserTemp = `${browserStateFile}.${suffix}`;
	const previousAuth = existsSync(authFile) ? readFileSync(authFile) : null;
	const previousBrowser = existsSync(browserStateFile) ? readFileSync(browserStateFile) : null;
	try {
		writeFileSync(authTemp, JSON.stringify(auth, null, 2), { mode: 0o600 });
		writeFileSync(
			browserTemp,
			JSON.stringify(
				{
					cookies: auth.cookies.map((cookie) => ({ ...cookie, expires: cookie.expires ?? -1 })),
					origins: []
				},
				null,
				2
			),
			{ mode: 0o600 }
		);
		renameSync(authTemp, authFile);
		renameSync(browserTemp, browserStateFile);
	} catch (error) {
		if (previousAuth) writeFileSync(authFile, previousAuth, { mode: 0o600 });
		else rmSync(authFile, { force: true });
		if (previousBrowser) writeFileSync(browserStateFile, previousBrowser, { mode: 0o600 });
		else rmSync(browserStateFile, { force: true });
		throw error;
	} finally {
		rmSync(authTemp, { force: true });
		rmSync(browserTemp, { force: true });
	}
}

const authCommand = defineCommand({
	meta: { name: 'auth', description: 'Manage local development authentication' },
	subCommands: {
		login: defineCommand({
			meta: { name: 'login', description: 'Save a genuine Better Auth development session' },
			args: {
				email: { type: 'string', description: 'Select a user by email' },
				'user-id': { type: 'string', description: 'Select a user by ID' }
			},
			async run({ args }) {
				const email = args.email?.trim();
				const userId = args['user-id']?.trim();
				if (Boolean(email) === Boolean(userId)) throw new Error('Provide exactly one selector.');
				const previous = loadAuth();
				if (previous) await revoke(previous.cookies);
				const response = await fetch(`${serverUrl()}/__dev/auth/login`, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(email ? { email } : { userId }),
					signal: AbortSignal.timeout(10_000)
				});
				if (!response.ok) throw await responseError(response);
				const headers =
					response.headers.getSetCookie?.() ??
					splitSetCookie(response.headers.get('set-cookie') ?? '');
				const cookies = headers.filter(Boolean).map(parseSetCookie);
				if (cookies.length === 0) throw new Error('Development login returned no session cookie.');
				const session = await verifySession(cookies);
				try {
					resetBrowser();
					saveAuth({ cookies, createdAt: new Date().toISOString() });
				} catch (error) {
					await revoke(cookies);
					throw error;
				}
				console.log(`Authenticated as ${session.user.email} (${session.user.id}).`);
			}
		}),
		status: defineCommand({
			meta: { name: 'status', description: 'Verify the saved session' },
			async run() {
				const auth = loadAuth();
				if (!auth) throw new Error('Not authenticated.');
				const session = await verifySession(auth.cookies);
				console.log(`Authenticated as ${session.user.email} (${session.user.id}).`);
				console.log(`Session expires ${session.session.expiresAt}.`);
			}
		}),
		clear: defineCommand({
			meta: { name: 'clear', description: 'Revoke and clear the saved session' },
			async run() {
				const auth = loadAuth();
				if (auth) await revoke(auth.cookies);
				resetBrowser();
				rmSync(authFile, { force: true });
				rmSync(browserStateFile, { force: true });
				console.log('Authentication state cleared.');
			}
		})
	}
});

function resolveBrowserArgs(args: string[]): string[] {
	return args.map((argument, index) =>
		args[index - 1] === 'open' && argument.startsWith('/')
			? new URL(argument, serverUrl()).toString()
			: argument
	);
}

function runBrowser(args: string[]): void {
	const id = browserSessionId();
	const shouldLoadState = existsSync(browserStateFile) && args.includes('open');
	const child = spawn(
		'agent-browser',
		[
			...(shouldLoadState ? ['--state', browserStateFile] : []),
			'--session',
			id,
			...resolveBrowserArgs(args)
		],
		{ cwd: rootDir, stdio: 'inherit' }
	);
	child.once('error', (error) => {
		console.error(error.message);
		process.exit(1);
	});
	child.once('exit', (code) => process.exit(code ?? 0));
}

function runBrowserSync(args: string[]): void {
	const id = browserSessionId();
	const shouldLoadState = existsSync(browserStateFile) && args.includes('open');
	const result = spawnSync(
		'agent-browser',
		[
			...(shouldLoadState ? ['--state', browserStateFile] : []),
			'--session',
			id,
			...resolveBrowserArgs(args)
		],
		{ cwd: rootDir, stdio: 'inherit', timeout: 30_000 }
	);
	if (result.error) throw result.error;
	if (result.status !== 0) throw new Error(`agent-browser failed: ${args.join(' ')}`);
}

const componentsCommand = defineCommand({
	meta: { name: 'components', description: 'Open and capture component playground scenarios' },
	subCommands: {
		open: defineCommand({
			meta: { name: 'open', description: 'Open a component scenario in the scoped browser' },
			args: {
				scenario: { type: 'string', description: 'Scenario ID' },
				state: { type: 'string', description: 'Scenario state ID' },
				aspect: {
					type: 'string',
					default: 'desktop',
					description: 'Preview aspect: phone, square, or desktop'
				}
			},
			run({ args }) {
				const path = componentPlaygroundPath(args);
				runBrowserSync(['open', path]);
				runBrowserSync(['wait', '[data-dev-scenario-ready="true"]']);
			}
		}),
		screenshot: defineCommand({
			meta: { name: 'screenshot', description: 'Capture one deterministic scenario canvas' },
			args: {
				scenario: { type: 'string', description: 'Scenario ID' },
				state: { type: 'string', description: 'Scenario state ID' },
				aspect: {
					type: 'string',
					default: 'desktop',
					description: 'Preview aspect: phone, square, or desktop'
				},
				output: { type: 'string', description: 'PNG output path' }
			},
			run({ args }) {
				if (!args.scenario || !args.state) {
					throw new Error('Screenshot requires --scenario and --state.');
				}
				const aspect = args.aspect ?? 'desktop';
				const output = args.output
					? resolve(rootDir, args.output)
					: defaultScreenshotPath(rootDir, args.scenario, args.state, aspect);
				if (!output.toLowerCase().endsWith('.png'))
					throw new Error('Screenshot output must be a PNG.');
				mkdirSync(dirname(output), { recursive: true, mode: 0o700 });
				const path = componentPlaygroundPath({
					scenario: args.scenario,
					state: args.state,
					aspect,
					capture: true
				});
				runBrowserSync(['open', path]);
				runBrowserSync(['wait', '[data-dev-scenario-ready="true"]']);
				runBrowserSync(['screenshot', '[data-dev-scenario-canvas]', output]);
				console.log(`Saved ${output}`);
			}
		})
	}
});

type LogEntry = Record<string, unknown>;

const levelRank = { debug: 10, info: 20, warn: 30, error: 40 } as const;

function nested(entry: LogEntry, path: string): unknown {
	return path.split('.').reduce<unknown>((value, key) => {
		return value && typeof value === 'object' ? (value as LogEntry)[key] : undefined;
	}, entry);
}

function firstString(entry: LogEntry, paths: string[]): string | undefined {
	for (const path of paths) {
		const value = nested(entry, path);
		if (typeof value === 'string' && value) return value;
	}
}

function parseSince(value: string | undefined): number | undefined {
	if (!value) return;
	const relative = /^(\d+)(s|m|h|d)$/.exec(value);
	if (relative) {
		const units = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 } as const;
		return Date.now() - Number(relative[1]) * units[relative[2] as keyof typeof units];
	}
	const parsed = Date.parse(value);
	if (Number.isNaN(parsed)) throw new Error('Use an ISO timestamp or a duration such as 15m.');
	return parsed;
}

function formatLog(entry: LogEntry, expanded: boolean): string {
	if (expanded) return JSON.stringify(entry, null, 2);
	const timestamp = firstString(entry, ['timestamp', 'capturedAt']);
	const time = timestamp ? new Date(timestamp).toLocaleTimeString('en-GB') : '--:--:--';
	const clientLevel = firstString(entry, ['client.level']);
	const level = (clientLevel ?? firstString(entry, ['level']) ?? 'info').toUpperCase();
	const source = firstString(entry, ['source']) ?? 'server';
	const service =
		firstString(entry, ['client.service', 'service', 'environment.service']) ?? 'juno';
	const method = firstString(entry, ['method', 'request.method']);
	const route = firstString(entry, ['path', 'route', 'request.path', 'client.path']);
	const message = firstString(entry, ['message', 'client.message', 'client.action']);
	const status = nested(entry, 'status');
	const duration = nested(entry, 'duration');
	const details = [
		method,
		route,
		status === undefined ? undefined : String(status),
		typeof duration === 'number' ? `${duration}ms` : undefined,
		message
	].filter(Boolean);
	return `${time} ${level.padEnd(5)} ${source.padEnd(7)} [${service}] ${details.join(' ')}`;
}

const logsCommand = defineCommand({
	meta: { name: 'logs', description: 'Read captured server and browser logs' },
	args: {
		level: { type: 'string', description: 'Minimum level: debug, info, warn, or error' },
		source: { type: 'string', description: 'Filter by client, server, or runtime' },
		service: { type: 'string', description: 'Filter by service name' },
		request: { type: 'string', description: 'Filter by request ID' },
		user: { type: 'string', description: 'Filter by user ID' },
		organization: { type: 'string', description: 'Filter by organization ID or slug' },
		route: { type: 'string', description: 'Filter by route or request path' },
		since: { type: 'string', description: 'ISO timestamp or relative duration such as 15m' },
		limit: { type: 'string', default: '100', description: 'Maximum matching entries' },
		expand: { type: 'boolean', description: 'Pretty-print complete structured events' },
		json: { type: 'boolean', description: 'Emit matching events as NDJSON' }
	},
	run({ args }) {
		const file = join(devDir, 'logs.ndjson');
		if (!existsSync(file)) throw new Error('No captured logs yet. Start Juno with pnpm dev.');
		const minimumLevel = args.level?.toLowerCase();
		if (minimumLevel && !(minimumLevel in levelRank)) {
			throw new Error('Level must be debug, info, warn, or error.');
		}
		const limit = Number(args.limit);
		if (!Number.isInteger(limit) || limit < 1 || limit > 10_000) {
			throw new Error('Limit must be between 1 and 10000.');
		}
		const since = parseSince(args.since);
		const entries = readFileSync(file, 'utf8')
			.split('\n')
			.filter(Boolean)
			.flatMap((line): LogEntry[] => {
				try {
					return [JSON.parse(line) as LogEntry];
				} catch {
					return [];
				}
			})
			.filter((entry) => {
				const effectiveLevel = firstString(entry, ['client.level', 'level']) ?? 'info';
				const timestamp = firstString(entry, ['timestamp', 'capturedAt']);
				return (
					(!minimumLevel ||
						(levelRank[effectiveLevel as keyof typeof levelRank] ?? 20) >=
							levelRank[minimumLevel as keyof typeof levelRank]) &&
					(!args.source || firstString(entry, ['source']) === args.source) &&
					(!args.service ||
						firstString(entry, ['client.service', 'service', 'environment.service']) ===
							args.service) &&
					(!args.request || firstString(entry, ['requestId', 'request.id']) === args.request) &&
					(!args.user || firstString(entry, ['user.id', 'client.userId']) === args.user) &&
					(!args.organization ||
						[
							firstString(entry, ['organization.id']),
							firstString(entry, ['organization.slug'])
						].includes(args.organization)) &&
					(!args.route ||
						(firstString(entry, ['path', 'route', 'request.path', 'client.path']) ?? '').includes(
							args.route
						)) &&
					(!since || Boolean(timestamp && Date.parse(timestamp) >= since))
				);
			})
			.slice(-limit);

		for (const entry of entries) {
			console.log(args.json ? JSON.stringify(entry) : formatLog(entry, Boolean(args.expand)));
		}
	}
});

const sqlCommand = defineCommand({
	meta: {
		name: 'sql',
		description: 'Run SQL against local or staging Postgres'
	},
	args: {
		db: {
			type: 'string',
			default: 'organization',
			description: 'Database: control or organization'
		},
		local: { type: 'boolean', description: 'Local Compose Postgres (default)' },
		staging: {
			type: 'boolean',
			description: 'Read-only SSH to the Coolify Juno Postgres on larrisa'
		},
		json: { type: 'boolean', description: 'Print rows as JSON' },
		file: { type: 'string', alias: 'f', description: 'Read SQL from a file' },
		'ssh-host': {
			type: 'string',
			description: 'SSH host for --staging (default: larrisa)'
		},
		'install-readonly-role': {
			type: 'boolean',
			description: 'Create or refresh the staging juno_readonly role'
		},
		query: { type: 'positional', description: 'SQL statement', required: false }
	},
	async run({ args }) {
		const rest = Array.isArray(args._) ? args._.map(String) : [];
		try {
			await runSqlCommand(
				{
					database: parseSqlDatabase(args.db),
					target: resolveSqlTarget({
						local: Boolean(args.local),
						staging: Boolean(args.staging)
					}),
					json: Boolean(args.json),
					file: args.file,
					sshHost: args['ssh-host'],
					installReadonlyRole: Boolean(args['install-readonly-role']),
					query: joinSqlQuery(args.query, rest)
				},
				rootDir
			);
		} catch (error) {
			console.error(error instanceof Error ? error.message : String(error));
			process.exit(1);
		}
	}
});

const main = defineCommand({
	meta: { name: 'dev-cli', version: '0.1.0', description: 'Juno local development tools' },
	subCommands: {
		auth: authCommand,
		components: componentsCommand,
		logs: logsCommand,
		sql: sqlCommand,
		browser: defineCommand({
			meta: { name: 'browser', description: 'Run agent-browser with Juno auth and URL context' }
		})
	}
});

if (process.argv[2] === 'browser') runBrowser(process.argv.slice(3));
else {
	if (process.argv.length === 2) process.argv.push('--help');
	await runMain(main);
}
