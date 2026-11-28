import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const defaultTenantId = '707d0855-80ab-4e1f-a156-f1c4546cbf52';

const parseEnvFile = (path: string) => {
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
		if (!match) continue;
		values[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
	}
	return values;
};

const runCapture = (command: string, args: string[]) =>
	new Promise<{ code: number; stdout: string; stderr: string }>((resolvePromise) => {
		const child = spawn(command, args, { cwd: root });
		let stdout = '';
		let stderr = '';
		child.stdout.on('data', (chunk) => {
			stdout += String(chunk);
		});
		child.stderr.on('data', (chunk) => {
			stderr += String(chunk);
		});
		child.on('exit', (code) => {
			resolvePromise({ code: code ?? 1, stdout, stderr });
		});
	});

const extractToken = (output: string) => {
	const match = output.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
	return match?.[0];
};

const writeToken = (token: string) => {
	const devDir = resolve(root, '.dev');
	mkdirSync(devDir, { recursive: true, mode: 0o700 });
	writeFileSync(resolve(devDir, 'hatchet-token'), `${token}\n`, { mode: 0o600 });

	const varsPath = resolve(root, '.dev.vars');
	let contents: string;
	try {
		contents = readFileSync(varsPath, 'utf8');
	} catch {
		contents = readFileSync(resolve(root, '.dev.vars.example'), 'utf8');
	}

	if (/^HATCHET_CLIENT_TOKEN=/m.test(contents)) {
		contents = contents.replace(/^HATCHET_CLIENT_TOKEN=.*$/m, `HATCHET_CLIENT_TOKEN="${token}"`);
	} else {
		contents = `${contents.trimEnd()}\nHATCHET_CLIENT_TOKEN="${token}"\n`;
	}

	if (!/^HATCHET_SERVER_URL=/m.test(contents)) {
		contents += `HATCHET_SERVER_URL="http://127.0.0.1:8888"\n`;
	}
	if (!/^HATCHET_CLIENT_HOST_PORT=/m.test(contents)) {
		contents += `HATCHET_CLIENT_HOST_PORT="127.0.0.1:7077"\n`;
	}
	if (!/^HATCHET_CLIENT_TLS_STRATEGY=/m.test(contents)) {
		contents += `HATCHET_CLIENT_TLS_STRATEGY="none"\n`;
	}

	writeFileSync(varsPath, contents.endsWith('\n') ? contents : `${contents}\n`, { mode: 0o600 });
};

const command = process.argv[2];

if (command !== 'token') {
	throw new Error('Usage: tsx scripts/hatchet.ts token');
}

let existing: string | undefined;
try {
	existing = parseEnvFile(resolve(root, '.dev.vars')).HATCHET_CLIENT_TOKEN;
} catch {
	existing = undefined;
}

if (existing) {
	console.log('HATCHET_CLIENT_TOKEN already present in .dev.vars');
	process.exit(0);
}

const created = await runCapture('docker', [
	'compose',
	'exec',
	'-T',
	'hatchet',
	'./hatchet-admin',
	'token',
	'create',
	'--config',
	'./config',
	'--tenant-id',
	defaultTenantId,
	'--name',
	'juno-local'
]);

const token = extractToken(`${created.stdout}\n${created.stderr}`);
if (created.code !== 0 || !token) {
	throw new Error(`Failed to create a Hatchet token.\n${created.stdout}\n${created.stderr}`.trim());
}

writeToken(token);
console.log('Wrote HATCHET_CLIENT_TOKEN to .dev.vars and .dev/hatchet-token');
