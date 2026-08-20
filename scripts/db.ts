import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postgres from 'postgres';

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

const neonDatabaseUrl = (database: string) => {
	const fields = parseEnvFile(resolve(root, '.env.staging'));
	const host = fields.Host;
	const user = fields.Role;
	const password = fields.Password;
	if (!host || !user || !password) {
		throw new Error('.env.staging must define Host, Role, and Password for Neon.');
	}
	return `postgres://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:5432/${database}?sslmode=require`;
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
	await ensureHatchetDatabase(env);
	await run('docker', ['compose', 'up', '-d', '--wait'], env);
	await run('pnpm', ['exec', 'tsx', 'scripts/hatchet.ts', 'token'], env);
} else if (command === 'down') {
	await run('docker', ['compose', 'down'], env);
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
} else if (command === 'migrate-staging') {
	await run('pnpm', ['exec', 'drizzle-kit', 'migrate', '--config', 'drizzle.control.config.ts'], {
		...env,
		CONTROL_DATABASE_URL: neonDatabaseUrl('juno_control')
	});
	await run(
		'pnpm',
		['exec', 'drizzle-kit', 'migrate', '--config', 'drizzle.organization.config.ts'],
		{ ...env, ORGANIZATION_DATABASE_URL: neonDatabaseUrl('juno_organization') }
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
	throw new Error('Usage: tsx scripts/db.ts <up|down|migrate|migrate-staging|seed>');
}
