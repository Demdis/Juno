import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCommand, type CommandDef } from 'citty';
import { chromium } from 'playwright';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDiagnosticsCommands, type DiagnosticsConfig } from './dev-cli-diagnostics';

let root: string;
let config: DiagnosticsConfig;
let server: Server;
let foreign: Server;
let foreignUrl: string;
let foreignRequests: number;
let sessionValid: boolean;
let brokenPage: boolean;
let requests: { path: string; method: string; cookie?: string; body: string }[];
let commands: ReturnType<typeof createDiagnosticsCommands>;
let previousExitCode: typeof process.exitCode;

async function listen(server: Server): Promise<string> {
	await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
	const address = server.address();
	if (!address || typeof address === 'string') throw new Error('Expected a TCP listener.');
	return `http://127.0.0.1:${address.port}`;
}

async function close(server: Server): Promise<void> {
	server.closeAllConnections();
	await new Promise<void>((done) => server.close(() => done()));
}

function invoke(command: keyof typeof commands, rawArgs: string[] = []) {
	return runCommand(commands[command] as CommandDef, { rawArgs });
}

function printed(): string {
	return vi
		.mocked(console.log)
		.mock.calls.map((call) => call.join(' '))
		.join('\n');
}

beforeEach(async () => {
	previousExitCode = process.exitCode;
	root = mkdtempSync(join(tmpdir(), 'juno-diagnostics-'));
	requests = [];
	foreignRequests = 0;
	sessionValid = true;
	brokenPage = false;
	foreign = createServer((_req, res) => {
		foreignRequests++;
		res.end('foreign');
	});
	foreignUrl = await listen(foreign);
	server = createServer(async (req, res) => {
		let body = '';
		for await (const chunk of req) body += chunk.toString();
		requests.push({
			path: req.url ?? '/',
			method: req.method ?? '',
			cookie: req.headers.cookie,
			body
		});
		if (req.url === '/redirect') {
			res.writeHead(302, { location: `${foreignUrl}/stolen` });
			res.end();
			return;
		}
		if (req.url === '/not-modified') {
			res.writeHead(304);
			res.end();
			return;
		}
		if (req.url === '/__dev/auth/session') {
			res.setHeader('content-type', 'application/json');
			res.end(
				JSON.stringify(
					sessionValid
						? {
								user: { id: 'synthetic-private-user' },
								session: { expiresAt: '2099-01-01T00:00:00Z' }
							}
						: null
				)
			);
			return;
		}
		if (req.url === '/page' || req.url === '/unhydrated' || req.url === '/auth/sign-in') {
			res.setHeader('content-type', 'text/html');
			res.end(`<!doctype html><html><body style="margin:0"><div id="canvas" style="width:100px;height:50px">Synthetic fixture</div>
				<button onclick="console.log('clicked')">Click</button><input id="field"><div style="height:1500px"></div>
				<script>
				console.log('fixture-log'); console.warn('fixture-warn');
				${brokenPage ? "console.error('sensitive-browser-error');" : ''}
				${req.url === '/unhydrated' ? '' : "setTimeout(() => document.documentElement.dataset.hydrated = 'true', 30);"}
				</script></body></html>`);
			return;
		}
		if (req.url === '/fail') res.statusCode = 503;
		res.setHeader('x-private', 'sensitive-header');
		res.end('sensitive-response-body'.repeat(1000));
	});
	const serverUrl = await listen(server);
	config = {
		rootDir: root,
		serverUrl: () => serverUrl,
		authFile: join(root, 'auth.json'),
		browserStateFile: join(root, 'browser.json'),
		browserSessionId: () => 'juno-synthetic'
	};
	writeFileSync(
		config.authFile,
		JSON.stringify({
			cookies: [
				{
					name: 'session',
					value: 'synthetic-cookie-secret',
					domain: '127.0.0.1',
					path: '/',
					httpOnly: true,
					secure: false,
					sameSite: 'Lax'
				}
			]
		})
	);
	mkdirSync(join(root, '.dev'));
	writeFileSync(join(root, '.dev/logs.ndjson'), '{"level":"error","message":"sensitive-log"}\n');
	// Doctor must not connect to any developer database in these contract tests.
	vi.stubEnv('CONTROL_DATABASE_URL', 'postgres://private:secret@remote.invalid/control');
	vi.stubEnv('ORGANIZATION_DATABASE_URL', 'postgres://private:secret@remote.invalid/organization');
	vi.spyOn(console, 'log').mockImplementation(() => {});
	commands = createDiagnosticsCommands(config);
});

afterEach(async () => {
	await Promise.all([close(server), close(foreign)]);
	rmSync(root, { recursive: true, force: true });
	process.exitCode = previousExitCode;
	vi.restoreAllMocks();
	vi.unstubAllEnvs();
});

describe('diagnostic command contracts', () => {
	it('returns all six commands and shows safe configuration without reading credentials', async () => {
		writeFileSync(config.authFile, 'not-json-synthetic-secret');
		config.serverUrl = () => 'http://127.0.0.1:1234/?token=sensitive-query';
		expect(Object.keys(commands)).toEqual([
			'info',
			'doctor',
			'screenshot',
			'console',
			'interact',
			'test-route'
		]);
		await invoke('info');
		expect(JSON.parse(printed())).toMatchObject({
			authSaved: true,
			browserStateSaved: false,
			serverOrigin: 'http://127.0.0.1:1234'
		});
		expect(printed()).not.toMatch(/synthetic-secret|sensitive-query/);
	});

	it('lists captures without navigation or authentication parsing', async () => {
		mkdirSync(join(root, '.dev/screenshots'));
		writeFileSync(join(root, '.dev/screenshots/example.png'), 'fixture');
		writeFileSync(config.authFile, 'invalid');
		await invoke('screenshot', ['--list']);
		expect(printed()).toContain('example.png');
		expect(requests).toEqual([]);
	});

	it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
		'sends one actual %s request and keeps body/headers private',
		async (method) => {
			await invoke('test-route', ['/echo', '--method', method, '--data', '{"private":"input"}']);
			expect(requests).toEqual([
				{
					path: '/echo',
					method,
					body: '{"private":"input"}',
					cookie: 'session=synthetic-cookie-secret'
				}
			]);
			expect(printed()).toBe('HTTP 200');
		}
	);

	it('fails non-2xx without disclosing or retrying the response', async () => {
		await expect(
			invoke('test-route', ['/fail', '--method', 'POST', '--data', '{}'])
		).rejects.toThrow('HTTP 503');
		expect(requests).toHaveLength(1);
		expect(printed()).not.toMatch(/sensitive|synthetic-cookie/);
	});

	it('only prints a bounded response when explicitly requested', async () => {
		await invoke('test-route', ['/echo', '--show-response', '--max-response', '24']);
		expect(printed()).toBe(
			`HTTP 200\n${'sensitive-response-body'.repeat(2).slice(0, 24)}\n[response truncated]`
		);
		expect(printed()).not.toContain('sensitive-header');
	});

	it('refuses foreign origins before sending cookies and never follows redirects', async () => {
		await expect(invoke('test-route', [`${foreignUrl}/steal`])).rejects.toThrow(
			'configured Juno origin'
		);
		await expect(invoke('test-route', ['/redirect'])).rejects.toThrow('HTTP 302');
		expect(foreignRequests).toBe(0);
		expect(requests).toHaveLength(1);
	});

	it('does not send expired, foreign-domain or wrong-path cookies', async () => {
		writeFileSync(
			config.authFile,
			JSON.stringify({
				cookies: [
					{ name: 'expired', value: 'x', domain: '127.0.0.1', path: '/', expires: 1 },
					{ name: 'foreign', value: 'x', domain: 'elsewhere.invalid', path: '/' },
					{ name: 'path', value: 'x', domain: '127.0.0.1', path: '/private' }
				]
			})
		);
		await invoke('test-route', ['/echo']);
		expect(requests[0].cookie).toBeUndefined();
	});

	it('sends secure cookies over http only to loopback, as browsers do', async () => {
		// Orb portals give BETTER_AUTH_URL an https origin, so sessions arrive as __Secure- cookies.
		writeFileSync(
			config.authFile,
			JSON.stringify({
				cookies: [{ name: 'secure', value: 'x', domain: '127.0.0.1', path: '/', secure: true }]
			})
		);
		await invoke('test-route', ['/echo']);
		expect(requests[0].cookie).toBe('secure=x');
	});

	it('rejects invalid operations before starting a browser or HTTP request', async () => {
		await expect(invoke('test-route', ['/echo', '--data', '{}'])).rejects.toThrow(
			'cannot have a request body'
		);
		await expect(
			invoke('test-route', ['/echo', '--method', 'POST', '--screenshot'])
		).rejects.toThrow('requires GET');
		await expect(invoke('screenshot', ['--width', '0'])).rejects.toThrow('--width');
		await expect(invoke('console', ['--duration', 'NaN'])).rejects.toThrow('--duration');
		await expect(invoke('interact')).rejects.toThrow('explicit');
		expect(requests).toEqual([]);
	});

	it('doctor verifies live auth, detects revoked state and never prints session/log/DB contents', async () => {
		await invoke('doctor', ['--json', '--no-render']);
		let report = JSON.parse(printed());
		expect(report.checks).toContainEqual(expect.objectContaining({ id: 'auth', status: 'PASS' }));
		expect(report.checks).toContainEqual(expect.objectContaining({ id: 'render', status: 'SKIP' }));
		expect(requests.map((r) => r.method)).toEqual(['GET', 'GET']);
		expect(requests[1].cookie).toBe('session=synthetic-cookie-secret');
		expect(printed()).not.toMatch(/sensitive|private-user|cookie-secret|postgres:\/\//);
		expect(process.exitCode).toBe(1); // Deliberately nonlocal SQL configuration is refused.
		vi.mocked(console.log).mockClear();
		sessionValid = false;
		await invoke('doctor', ['--json', '--no-render']);
		report = JSON.parse(printed());
		expect(report.checks).toContainEqual(expect.objectContaining({ id: 'auth', status: 'FAIL' }));
	});
});

// Real browser contracts, not mocks of private helpers. Fresh installations without
// Chromium still run all HTTP/CLI contracts; install the pinned browser to run these.
describe.skipIf(!existsSync(chromium.executablePath()))('one-shot Playwright commands', () => {
	it('captures viewport, full page and selector at the requested dimensions after hydration', async () => {
		await invoke('screenshot', [
			'--path',
			'/page',
			'--width',
			'320',
			'--height',
			'240',
			'--output',
			'viewport.png'
		]);
		const png = readFileSync(join(root, 'viewport.png'));
		expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([640, 480]);
		await invoke('screenshot', ['--path', '/page', '--full', '--output', 'full.png']);
		expect(readFileSync(join(root, 'full.png')).readUInt32BE(20)).toBeGreaterThan(1440);
		await invoke('screenshot', [
			'--path',
			'/page',
			'--selector',
			'#canvas',
			'--output',
			'element.png'
		]);
		const element = readFileSync(join(root, 'element.png'));
		expect([element.readUInt32BE(16), element.readUInt32BE(20)]).toEqual([200, 100]);
		expect(
			requests
				.filter((r) => r.path === '/page')
				.every((r) => r.cookie === 'session=synthetic-cookie-secret')
		).toBe(true);
	}, 30_000);

	it('fails closed on missing hydration, navigation errors and cross-port redirects', async () => {
		await expect(
			invoke('screenshot', ['--path', '/unhydrated', '--timeout', '300', '--output', 'missing.png'])
		).rejects.toThrow('Raw errors are omitted');
		expect(existsSync(join(root, 'missing.png'))).toBe(false);
		await expect(invoke('screenshot', ['--path', '/fail'])).rejects.toThrow('HTTP 503');
		await expect(invoke('screenshot', ['--path', '/redirect'])).rejects.toThrow();
		expect(foreignRequests).toBe(0);
	}, 30_000);

	it('filters and appends console capture without echoing browser text', async () => {
		await invoke('console', ['--path', '/page', '--duration', '0', '--level', 'warn']);
		const file = join(root, '.dev/console.log');
		const first = readFileSync(file, 'utf8');
		expect(JSON.parse(first)).toMatchObject({ level: 'warn', text: 'fixture-warn' });
		await invoke('console', ['--path', '/page', '--duration', '0', '--level', 'warn', '--append']);
		expect(readFileSync(file, 'utf8').trim().split('\n')).toHaveLength(2);
		expect(printed()).not.toContain('fixture-warn');
	}, 30_000);

	it('performs explicit click, fill and action then saves captures', async () => {
		await invoke('interact', [
			'--path',
			'/page',
			'--click',
			'button',
			'--type',
			'#field:hello:world',
			'--action',
			"(async () => { console.log(document.querySelector('#field').value); console.log('cache-status', (await fetch('/not-modified')).status); })()",
			'--wait',
			'0',
			'--console',
			'--screenshot',
			'--output',
			'interaction.png'
		]);
		const lines = readFileSync(join(root, '.dev/console.log'), 'utf8');
		expect(lines).toContain('clicked');
		expect(lines).toContain('hello:world');
		expect(lines).toContain('cache-status 304');
		expect(existsSync(join(root, 'interaction.png'))).toBe(true);
		expect(printed()).not.toContain('hello:world');
	}, 30_000);

	it('doctor detects browser errors even when the hydration marker exists', async () => {
		brokenPage = true;
		await invoke('doctor', ['--json']);
		const report = JSON.parse(printed());
		expect(report.checks).toContainEqual(expect.objectContaining({ id: 'render', status: 'FAIL' }));
		expect(printed()).not.toContain('sensitive-browser-error');
	}, 30_000);
});
