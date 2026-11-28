import { spawn } from 'node:child_process';
import {
	appendFileSync,
	chmodSync,
	existsSync,
	mkdirSync,
	readFileSync,
	renameSync,
	statSync
} from 'node:fs';
import { join, resolve } from 'node:path';
import { parseEnv } from 'node:util';

const rootDir = resolve(import.meta.dirname, '..');
const devDir = join(rootDir, '.dev');
const logFile = join(devDir, 'logs.ndjson');
const ANSI_PATTERN = new RegExp(`${String.fromCharCode(27)}\\[[0-?]*[ -/]*[@-~]`, 'g');
const MAX_LOG_BYTES = 10 * 1024 * 1024;

mkdirSync(devDir, { recursive: true, mode: 0o700 });
if (existsSync(logFile) && statSync(logFile).size >= MAX_LOG_BYTES) {
	renameSync(logFile, `${logFile}.1`);
}
appendFileSync(logFile, '', { mode: 0o600 });
chmodSync(logFile, 0o600);

function record(line: string, stream: 'stdout' | 'stderr') {
	const clean = line.replace(ANSI_PATTERN, '').trimEnd();
	if (!clean) return;

	let entry: Record<string, unknown>;
	try {
		const parsed = JSON.parse(clean) as unknown;
		entry =
			parsed && typeof parsed === 'object' && !Array.isArray(parsed)
				? (parsed as Record<string, unknown>)
				: { message: clean };
	} catch {
		entry = { message: clean };
	}

	appendFileSync(
		logFile,
		`${JSON.stringify({
			capturedAt: new Date().toISOString(),
			source: entry.source ?? 'runtime',
			level: entry.level ?? (stream === 'stderr' ? 'error' : 'info'),
			...entry
		})}\n`
	);
}

function capture(
	stream: NodeJS.ReadableStream,
	destination: NodeJS.WriteStream,
	name: 'stdout' | 'stderr'
) {
	let buffered = '';
	stream.setEncoding('utf8');
	stream.on('data', (chunk: string) => {
		destination.write(chunk);
		buffered += chunk;
		const lines = buffered.split(/\r?\n/);
		buffered = lines.pop() ?? '';
		for (const line of lines) record(line, name);
	});
	stream.on('end', () => {
		if (buffered) record(buffered, name);
	});
}

const viteArgs = process.argv.slice(2);
if (viteArgs[0] === '--') viteArgs.shift();

// The Node runtime reads its platform environment from process.env. .dev.vars is authoritative for
// local development, except database URLs exported in the shell, which select another database.
const varsPath = join(rootDir, '.dev.vars');
const devVars = existsSync(varsPath) ? parseEnv(readFileSync(varsPath, 'utf8')) : {};
const env = { ...process.env, ...devVars };
for (const name of ['CONTROL_DATABASE_URL', 'ORGANIZATION_DATABASE_URL']) {
	if (process.env[name]) env[name] = process.env[name];
}

const child = spawn('pnpm', ['exec', 'vite', 'dev', ...viteArgs], {
	cwd: rootDir,
	env,
	stdio: ['inherit', 'pipe', 'pipe']
});

capture(child.stdout, process.stdout, 'stdout');
capture(child.stderr, process.stderr, 'stderr');

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
	process.on(signal, () => child.kill(signal));
}

child.on('error', (error) => {
	record(error.message, 'stderr');
	console.error(error.message);
	process.exit(1);
});
child.on('exit', (code, signal) => {
	if (signal) process.kill(process.pid, signal);
	else process.exit(code ?? 1);
});
