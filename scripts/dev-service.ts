import { spawn, spawnSync } from 'node:child_process';
import {
	closeSync,
	existsSync,
	mkdirSync,
	openSync,
	readFileSync,
	rmSync,
	writeFileSync,
	writeSync
} from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const devDir = join(rootDir, '.dev');
const pidFile = join(devDir, 'server.pid');
const logFile = join(devDir, 'server.log');
const configFile = join(devDir, 'config.json');
const action = process.argv[2];

function readPid() {
	if (!existsSync(pidFile)) return undefined;
	const pid = Number.parseInt(readFileSync(pidFile, 'utf8').trim(), 10);
	return Number.isSafeInteger(pid) && pid > 0 ? pid : undefined;
}

function isRunning(pid: number) {
	try {
		process.kill(process.platform === 'win32' ? pid : -pid, 0);
		return true;
	} catch (error) {
		return (error as NodeJS.ErrnoException).code === 'EPERM';
	}
}

function removePidFile() {
	rmSync(pidFile, { force: true });
}

function readConfiguredPort() {
	if (!existsSync(configFile)) return undefined;
	try {
		const config = JSON.parse(readFileSync(configFile, 'utf8')) as { port?: unknown };
		return typeof config.port === 'number' ? config.port : undefined;
	} catch {
		return undefined;
	}
}

async function canListenOn(port: number, host: string) {
	return await new Promise<boolean>((resolveListen) => {
		const server = createServer();
		server.unref();
		server.once('error', () => resolveListen(false));
		server.listen(port, host, () => server.close(() => resolveListen(true)));
	});
}

async function canListen(port: number) {
	const [ipv4, ipv6] = await Promise.all([
		canListenOn(port, '127.0.0.1'),
		canListenOn(port, '::1')
	]);
	return ipv4 && ipv6;
}

async function findAvailablePort() {
	const requestedPort = Number.parseInt(process.env.PORT ?? '5173', 10);
	if (!Number.isInteger(requestedPort) || requestedPort < 1 || requestedPort > 65_535) {
		throw new Error(`Invalid PORT: ${process.env.PORT}`);
	}
	for (let candidate = requestedPort; candidate <= 65_535; candidate += 1) {
		if (await canListen(candidate)) return candidate;
	}
	throw new Error(`No available port at or above ${requestedPort}.`);
}

async function start() {
	mkdirSync(devDir, { recursive: true, mode: 0o700 });
	const existingPid = readPid();
	if (existingPid && isRunning(existingPid)) {
		console.log(`Juno development server is already running (PID ${existingPid}).`);
		return;
	}
	removePidFile();

	const port = await findAvailablePort();
	const url = `http://localhost:${port}`;
	writeFileSync(configFile, `${JSON.stringify({ port })}\n`, { mode: 0o600 });
	const log = openSync(logFile, 'w', 0o600);
	writeSync(log, `Juno development server: ${url}\n`);
	const child = spawn('pnpm', ['dev', '--', '--port', String(port), '--strictPort'], {
		cwd: rootDir,
		detached: true,
		env: process.env,
		stdio: ['ignore', log, log]
	});

	try {
		await new Promise<void>((resolveSpawn, rejectSpawn) => {
			child.once('spawn', resolveSpawn);
			child.once('error', rejectSpawn);
		});
	} finally {
		closeSync(log);
	}

	child.unref();
	writeFileSync(pidFile, `${child.pid}\n`, { mode: 0o600 });
	console.log(`Started Juno development server at ${url} (PID ${child.pid}).`);
	console.log('Observe it with: pnpm dev:logs');
}

function status() {
	const pid = readPid();
	if (pid && isRunning(pid)) {
		const configuredPort = readConfiguredPort();
		const location = configuredPort ? ` at http://localhost:${configuredPort}` : '';
		console.log(`Juno development server is running${location} (PID ${pid}).`);
		return;
	}
	removePidFile();
	console.log('Juno development server is stopped.');
	process.exitCode = 1;
}

async function stop() {
	const pid = readPid();
	if (!pid || !isRunning(pid)) {
		removePidFile();
		console.log('Juno development server is already stopped.');
		return;
	}

	const target = process.platform === 'win32' ? pid : -pid;
	process.kill(target, 'SIGTERM');
	for (let attempt = 0; attempt < 50 && isRunning(pid); attempt += 1) {
		await new Promise((resolveWait) => setTimeout(resolveWait, 100));
	}
	if (isRunning(pid)) process.kill(target, 'SIGKILL');
	removePidFile();
	console.log('Stopped Juno development server.');
}

function logs() {
	const pid = readPid();
	if (!pid || !isRunning(pid)) {
		removePidFile();
		throw new Error('The background server is stopped. Start it with pnpm dev:start.');
	}
	if (!existsSync(logFile)) throw new Error('The background server log does not exist.');
	const result = spawnSync('tail', ['-n', '100', '-f', logFile], { stdio: 'inherit' });
	if (result.error) throw result.error;
	if (result.signal) process.kill(process.pid, result.signal);
	process.exitCode = result.status ?? 0;
}

switch (action) {
	case 'start':
		await start();
		break;
	case 'status':
		status();
		break;
	case 'logs':
		logs();
		break;
	case 'stop':
		await stop();
		break;
	default:
		console.error('Usage: dev-service.ts <start|status|logs|stop>');
		process.exitCode = 1;
}
