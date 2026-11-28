import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postgres from 'postgres';
import {
	downloadInternalDataset,
	resolveDevelopmentDataset,
	setupInternalDataset
} from './db-internal';

const root = resolve(import.meta.dirname, '..');

const parseEnvFile = (path: string) => {
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
		if (!match) continue;
		values[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
	}
	return values;
};

const loadDevVars = () => {
	const env: Record<string, string> = { ...process.env } as Record<string, string>;
	try {
		for (const [key, value] of Object.entries(parseEnvFile(resolve(root, '.dev.vars')))) {
			env[key] ??= value;
		}
	} catch {
		// .dev.vars is optional when the caller already exported the URLs.
	}
	return env;
};

const run = (command: string, args: string[], env: NodeJS.ProcessEnv) =>
	new Promise<void>((resolvePromise, reject) => {
		const child = spawn(command, args, { cwd: root, env, stdio: 'inherit' });
		child.on('exit', (code) => {
			if (code === 0) resolvePromise();
			else reject(new Error(`${command} ${args.join(' ')} exited with ${code}`));
		});
	});

const requireUrl = (env: Record<string, string>, name: string) => {
	const value = env[name];
	if (!value) {
		throw new Error(
			`${name} is missing. Copy .dev.vars.example to .dev.vars and start Postgres with \`pnpm db:up\`.`
		);
	}
	return value;
};

const ensureHatchetDatabase = async (env: Record<string, string>) => {
	const controlUrl = env.CONTROL_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_control';
	const adminUrl = controlUrl.replace(/\/[^/]+(?:\?.*)?$/, '/postgres');
	const sql = postgres(adminUrl, { prepare: false });
	try {
		const [{ exists }] = await sql<{ exists: boolean }[]>`
			select exists(select 1 from pg_database where datname = 'juno_hatchet') as exists
		`;
		if (!exists) {
			await sql.unsafe('CREATE DATABASE juno_hatchet');
		}
	} finally {
		await sql.end();
	}
};

const command = process.argv[2];
const env = loadDevVars();

if (command === 'up') {
	await run('docker', ['compose', 'up', '-d', '--wait', 'postgres'], env);
	if (!process.argv.includes('--postgres-only')) {
		await ensureHatchetDatabase(env);
		await run('docker', ['compose', 'up', '-d', '--wait'], env);
		await run('pnpm', ['exec', 'tsx', 'scripts/hatchet.ts', 'token'], env);
	}
} else if (command === 'down') {
	await run('docker', ['compose', 'down'], env);
} else if (command === 'setup' || command === 'setup-internal') {
	const args = process.argv.slice(3);
	if (
		args.length &&
		(command !== 'setup-internal' || args.length !== 2 || args[0] !== '--dataset')
	) {
		throw new Error('Usage: pnpm db:setup:internal [--dataset <archive.tar.gz|directory>]');
	}
	const selected = resolveDevelopmentDataset(
		command === 'setup-internal' ? { ...env, JUNO_DEV_DATASET: 'internal' } : env
	);
	const databaseEnv = {
		...env,
		CONTROL_DATABASE_URL: selected.controlUrl,
		ORGANIZATION_DATABASE_URL: selected.organizationUrl
	};
	console.log(`[juno setup] using ${selected.mode} dataset`);
	if (selected.mode === 'internal') {
		// Download before touching databases. An unavailable private export must not fall back to demo.
		const datasetPath =
			args[1] ??
			(await downloadInternalDataset({
				env,
				path: resolve(root, '.dev/datasets/internal.tar.gz'),
				bucket: 'juno-dev-datasets',
				key: 'juno-internal-dataset-v3.tar.gz',
				expectedSha256: 'e6c064c75ee94995ef01c35d39c14b53150f70f70de47570045851b3aee2dfc6'
			}));
		await run('docker', ['compose', 'up', '-d', '--wait', 'postgres'], databaseEnv);
		await setupInternalDataset({ datasetPath, ...selected });
	} else {
		await run('docker', ['compose', 'up', '-d', '--wait', 'postgres'], databaseEnv);
		await run('pnpm', ['exec', 'tsx', 'scripts/db.ts', 'migrate'], databaseEnv);
		await run('pnpm', ['exec', 'tsx', 'scripts/db.ts', 'seed'], databaseEnv);
	}
	// Save only after success. Re-read to preserve other settings edited during setup.
	const configPath = resolve(root, '.dev.vars');
	let config = existsSync(configPath) ? readFileSync(configPath, 'utf8') : '';
	for (const [key, value] of Object.entries({
		CONTROL_DATABASE_URL: selected.controlUrl,
		ORGANIZATION_DATABASE_URL: selected.organizationUrl,
		JUNO_DEV_DATASET: selected.mode
	})) {
		const line = `${key}=${JSON.stringify(value)}`;
		const pattern = new RegExp(`^${key}\\s*=.*$`, 'gm');
		config = pattern.test(config)
			? config.replace(pattern, () => line)
			: `${config.trimEnd()}\n${line}\n`;
	}
	const temporaryPath = `${configPath}.${randomUUID()}.tmp`;
	try {
		writeFileSync(temporaryPath, config, { mode: 0o600, flag: 'wx' });
		renameSync(temporaryPath, configPath);
	} finally {
		rmSync(temporaryPath, { force: true });
	}
	console.log(
		`[juno setup] saved ${selected.mode} database selection in .dev.vars; restart the app if running`
	);
} else if (command === 'migrate') {
	const controlUrl = requireUrl(env, 'CONTROL_DATABASE_URL');
	const organizationUrl = requireUrl(env, 'ORGANIZATION_DATABASE_URL');
	await run('pnpm', ['exec', 'drizzle-kit', 'migrate', '--config', 'drizzle.control.config.ts'], {
		...env,
		CONTROL_DATABASE_URL: controlUrl
	});
	await run(
		'pnpm',
		['exec', 'drizzle-kit', 'migrate', '--config', 'drizzle.organization.config.ts'],
		{ ...env, ORGANIZATION_DATABASE_URL: organizationUrl }
	);
} else if (command === 'seed') {
	const control = postgres(requireUrl(env, 'CONTROL_DATABASE_URL'), { prepare: false });
	const organization = postgres(requireUrl(env, 'ORGANIZATION_DATABASE_URL'), { prepare: false });
	try {
		await control.file(resolve(root, 'fixtures/control/development-conversation.sql'));
		await organization.file(resolve(root, 'fixtures/organization/development-conversation.sql'));
	} finally {
		await control.end();
		await organization.end();
	}
} else {
	throw new Error(
		'Usage: tsx scripts/db.ts <up [--postgres-only]|down|migrate|seed|setup|setup-internal [--dataset <path>]>'
	);
}
