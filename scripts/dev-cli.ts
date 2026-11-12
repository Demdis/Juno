import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineCommand, runMain } from 'citty';
import { createBrowserCommand, runBrowserPassthrough } from './dev-cli/browser/command';
import { getBrowserSessionId, resetBrowserSession } from './dev-cli/browser/session';
import { createComponentsCommand } from './dev-cli-components';
import { createDiagnosticsCommands } from './dev-cli-diagnostics';
import { createLogsCommand, createTraceCommand } from './dev-cli-logs';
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
const browserConfig = { rootDir, agentBrowserStateFile: browserStateFile, serverUrl };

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

// Juno routes browser auth through server-side `auth.api` calls. Better Auth's `/api/auth/*`
// routes only match BETTER_AUTH_URL's exact origin, which is the portal (not loopback) in orbs.
async function verifySession(cookies: AuthCookie[]) {
	const response = await fetch(`${serverUrl()}/__dev/auth/session`, {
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
	// The application's own sign-out revokes the session and answers with a redirect.
	const response = await fetch(`${serverUrl()}/auth/sign-out`, {
		method: 'POST',
		headers: { cookie: cookieHeader(cookies), origin: serverUrl() },
		redirect: 'manual',
		signal: AbortSignal.timeout(10_000)
	});
	if (!response.ok && response.status !== 303) throw await responseError(response);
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
					await resetBrowserSession(rootDir);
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
				await resetBrowserSession(rootDir);
				rmSync(authFile, { force: true });
				rmSync(browserStateFile, { force: true });
				console.log('Authentication state cleared.');
			}
		})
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
		format: { type: 'string', description: 'Output format: table, json, or csv' },
		output: { type: 'string', alias: 'o', description: 'Write results to a file' },
		'max-rows': { type: 'string', description: 'Maximum rows to display' },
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
					format: args.format,
					output: args.output,
					maxRows: args['max-rows'],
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
		...createDiagnosticsCommands({
			rootDir,
			serverUrl,
			authFile,
			browserStateFile,
			browserSessionId: () => getBrowserSessionId(rootDir)
		}),
		auth: authCommand,
		components: createComponentsCommand({ rootDir, serverUrl }),
		logs: createLogsCommand(rootDir),
		trace: createTraceCommand(rootDir),
		sql: sqlCommand,
		browser: createBrowserCommand()
	}
});

if (process.argv[2] === 'browser') runBrowserPassthrough(browserConfig, process.argv.slice(3));
else {
	if (process.argv.length === 2) process.argv.push('--help');
	await runMain(main);
}
