import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { readMigrationFiles } from 'drizzle-orm/migrator';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
	console.error('Usage: /migrate.sh [--check]');
	process.exit(2);
}

// Both databases share this session lock. Do not run concurrent release migrations.
const controlUrl = process.env.CONTROL_DATABASE_URL;
const organizationUrl = process.env.ORGANIZATION_DATABASE_URL;
if (!controlUrl || !organizationUrl) throw new Error('Both database URLs are required');
const options = {
	max: 1,
	connection: {
		application_name: 'juno-release-migration',
		lock_timeout: '5000',
		statement_timeout: '120000'
	}
};
const lock = postgres(controlUrl, options);
const control = postgres(controlUrl, options);
const organization = postgres(organizationUrl, options);
let acquired = false;
try {
	[{ acquired }] = await lock`select pg_try_advisory_lock(190765, 1) as acquired`;
	if (!acquired) throw new Error('Another Juno migration is running');
	const pending = {};
	// Check both histories before mutating either database. Drizzle's timestamp
	// cursor alone would silently accept edits to already-applied SQL.
	for (const [name, sql] of [
		['control', control],
		['organization', organization]
	]) {
		const migrations = readMigrationFiles({ migrationsFolder: `/app/drizzle/${name}` });
		const [{ ledger }] = await sql`select to_regclass('drizzle.__drizzle_migrations') as ledger`;
		const rows = ledger
			? await sql`select hash, created_at from drizzle.__drizzle_migrations order by created_at`
			: [];
		const known = new Map(migrations.map((entry) => [entry.folderMillis, entry.hash]));
		const seen = new Set();
		for (const row of rows) {
			const timestamp = Number(row.created_at);
			if (seen.has(timestamp) || known.get(timestamp) !== row.hash) {
				throw Object.assign(new Error('Migration history differs from release'), {
					code: 'MIGRATION_HISTORY_MISMATCH'
				});
			}
			seen.add(timestamp);
		}
		const last = Number(rows.at(-1)?.created_at ?? 0);
		if (migrations.some((entry) => entry.folderMillis <= last && !seen.has(entry.folderMillis))) {
			throw Object.assign(new Error('Migration history has gaps'), {
				code: 'MIGRATION_HISTORY_GAP'
			});
		}
		pending[name] = migrations.filter((entry) => entry.folderMillis > last).length;
	}
	if (process.argv.includes('--check')) {
		console.log(JSON.stringify({ pending }));
	} else {
		await migrate(drizzle(control), { migrationsFolder: '/app/drizzle/control' });
		await migrate(drizzle(organization), { migrationsFolder: '/app/drizzle/organization' });
		console.log('Control and organization migrations complete');
	}
} catch (error) {
	// Database errors can include SQL data or connection details; retain only the safe code.
	console.error(
		'Migration failed; inspect database state before retrying.',
		error.code ?? 'migration-error'
	);
	process.exitCode = 1;
} finally {
	if (acquired) await lock`select pg_advisory_unlock(190765, 1)`.catch(() => {});
	await Promise.all([control.end(), organization.end(), lock.end()]);
}
