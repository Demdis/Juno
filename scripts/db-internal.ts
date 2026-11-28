import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
	chmodSync,
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { DrizzleQueryError } from 'drizzle-orm';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

const databaseKinds = ['control', 'organization'] as const;
type DatabaseKind = (typeof databaseKinds)[number];
type Row = Record<string, unknown>;
type Migration = { hash: string; created_at: number };
type Manifest = {
	format_version: number;
	files: Record<string, { sha256: string; bytes: number }>;
	counts: Record<string, number>;
};

// Authentication state, runtime queues, and opaque audit payloads must never be restored.
const allowedTables: Record<DatabaseKind, string[]> = {
	control: ['organization', 'organization_domain', 'user', 'member', 'user_preference'],
	organization: [
		'organization_state',
		'organization_source',
		'organization_source_tag',
		'participant',
		'participant_merge',
		'conversation',
		'conversation_access_grant',
		'conversation_flow_card',
		'conversation_number_sequence',
		'conversation_surface_content',
		'conversation_participant_attribution',
		'statement',
		'statement_translation',
		'statement_moderation_assessment',
		'conversation_card_submission',
		'metadata_answer',
		'vote',
		'vote_abuse_incident',
		'vote_invalidation'
	]
};

const sha256 = (value: Buffer | string) => createHash('sha256').update(value).digest('hex');
const identifier = (value: string) => `"${value.replaceAll('"', '""')}"`;

/** Prefer internal data for credentialed developers, without making public setup depend on R2. */
export function resolveDevelopmentDataset(env: NodeJS.ProcessEnv) {
	const preference = env.JUNO_DEV_DATASET || 'auto';
	if (!['auto', 'internal', 'demo'].includes(preference)) {
		throw new Error('JUNO_DEV_DATASET must be auto, internal, or demo.');
	}
	// Partial credentials also select internal, so misconfiguration cannot silently seed demo data.
	const internal =
		preference === 'internal' ||
		(preference === 'auto' &&
			['R2_URL', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'].some((key) => Boolean(env[key])));
	const urls = databaseKinds.map((kind) => {
		const key = kind === 'control' ? 'CONTROL_DATABASE_URL' : 'ORGANIZATION_DATABASE_URL';
		const url = localDatabaseUrl(env[key] || `postgres://juno:juno@127.0.0.1:5432/juno_${kind}`);
		// Keep demo data intact when upgrading an existing orb; custom database names stay explicit.
		if (url.pathname === `/juno_${kind}` || url.pathname === `/juno_internal_${kind}`) {
			url.pathname = internal ? `/juno_internal_${kind}` : `/juno_${kind}`;
		}
		return url.toString();
	});
	return {
		mode: internal ? ('internal' as const) : ('demo' as const),
		controlUrl: urls[0],
		organizationUrl: urls[1]
	};
}

/** Cache an immutable private dataset; never replace it with an unverified or partial download. */
export async function downloadInternalDataset(options: {
	env: NodeJS.ProcessEnv;
	path: string;
	bucket: string;
	key: string;
	expectedSha256: string;
}) {
	if (existsSync(options.path) && sha256(readFileSync(options.path)) === options.expectedSha256) {
		chmodSync(options.path, 0o600);
		console.log('[internal dataset] using verified cached archive');
		return options.path;
	}
	for (const key of ['R2_URL', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY']) {
		if (!options.env[key]) throw new Error(`${key} is required to download the internal dataset.`);
	}
	if (!URL.canParse(options.env.R2_URL!)) throw new Error('R2_URL must be an S3 API endpoint.');
	const endpoint = new URL(options.env.R2_URL!);
	const localHttp =
		endpoint.protocol === 'http:' &&
		['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname);
	if (
		(!localHttp && endpoint.protocol !== 'https:') ||
		endpoint.pathname !== '/' ||
		endpoint.search ||
		endpoint.username ||
		endpoint.password
	) {
		throw new Error(
			'R2_URL must be an HTTPS account S3 API endpoint without a bucket, path, credentials, or query.'
		);
	}
	const { GetObjectCommand, S3Client, S3ServiceException } = await import('@aws-sdk/client-s3');
	const client = new S3Client({
		endpoint: endpoint.toString(),
		region: 'auto',
		forcePathStyle: true,
		requestChecksumCalculation: 'WHEN_REQUIRED',
		responseChecksumValidation: 'WHEN_REQUIRED',
		credentials: {
			accessKeyId: options.env.R2_ACCESS_KEY_ID!,
			secretAccessKey: options.env.R2_SECRET_ACCESS_KEY!
		}
	});
	let bytes: Uint8Array;
	try {
		console.log(`[internal dataset] downloading s3://${options.bucket}/${options.key}`);
		const object = await client.send(
			new GetObjectCommand({ Bucket: options.bucket, Key: options.key })
		);
		if (!object.Body) throw new Error('Missing response body.');
		bytes = await object.Body.transformToByteArray();
	} catch (error) {
		// SDK errors can carry request/credential metadata or private response bodies.
		const status = error instanceof S3ServiceException ? error.$metadata.httpStatusCode : undefined;
		// eslint-disable-next-line preserve-caught-error -- SDK metadata and private response bodies must not enter logs.
		throw new Error(
			`Internal dataset download failed${status ? ` (HTTP ${status})` : ''}. Check R2_URL, credentials, and object read permission.`
		);
	} finally {
		client.destroy();
	}
	if (sha256(Buffer.from(bytes)) !== options.expectedSha256) {
		throw new Error('Internal dataset SHA-256 mismatch. The cached archive was not replaced.');
	}
	mkdirSync(dirname(options.path), { recursive: true, mode: 0o700 });
	const temporaryPath = `${options.path}.${randomUUID()}.tmp`;
	try {
		writeFileSync(temporaryPath, bytes, { mode: 0o600, flag: 'wx' });
		renameSync(temporaryPath, options.path);
	} finally {
		rmSync(temporaryPath, { force: true });
	}
	console.log(`[internal dataset] verified and cached ${bytes.length} bytes`);
	return options.path;
}

function parseDatasetJson<T>(value: string, path: string): T {
	try {
		return JSON.parse(value);
	} catch {
		// JSON.parse errors can quote private input. Report the file, not its contents.
		throw new Error(`Invalid dataset JSON in ${path}.`);
	}
}

function localDatabaseUrl(value: string) {
	if (!URL.canParse(value)) throw new Error('Invalid local database URL for internal dataset.');
	const url = new URL(value);
	if (
		!['postgres:', 'postgresql:'].includes(url.protocol) ||
		!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
		url.search ||
		!/^\/[a-zA-Z_][a-zA-Z0-9_]*$/.test(url.pathname) ||
		['/postgres', '/template0', '/template1'].includes(url.pathname)
	) {
		throw new Error(
			'Internal datasets require distinct, local Postgres databases without URL query parameters.'
		);
	}
	return url;
}

function readDataset(datasetPath: string, migrationsRoot: string) {
	const directory = statSync(datasetPath).isDirectory();
	const read = (path: string): Buffer => {
		try {
			return directory
				? readFileSync(join(datasetPath, path))
				: execFileSync('tar', ['-xOzf', datasetPath, path], {
						maxBuffer: 64 * 1024 * 1024,
						stdio: ['ignore', 'pipe', 'pipe']
					});
		} catch {
			// Subprocess errors can include stdout containing private records.
			throw new Error(`Cannot read internal dataset file ${path}. Check the archive or directory.`);
		}
	};
	const manifestBytes = read('manifest.json');
	const manifest = parseDatasetJson<Manifest>(manifestBytes.toString(), 'manifest.json');
	if (manifest.format_version !== 1) throw new Error('Unsupported internal dataset format.');
	const verifiedRead = (path: string) => {
		const expected = manifest.files[path];
		if (!expected) throw new Error(`Dataset manifest is missing ${path}.`);
		const bytes = read(path);
		if (bytes.length !== expected.bytes || sha256(bytes) !== expected.sha256) {
			throw new Error(`Dataset checksum mismatch: ${path}.`);
		}
		return bytes.toString();
	};
	const databases = databaseKinds.map((kind) => {
		const schema = parseDatasetJson<{ migrations: Migration[] }>(
			verifiedRead(`schema/juno_${kind}.json`),
			`schema/juno_${kind}.json`
		);
		const folder = join(migrationsRoot, kind);
		const migrations = readMigrationFiles({ migrationsFolder: folder });
		if (
			!schema.migrations.length ||
			!schema.migrations.every(
				(migration, index) =>
					migration.hash === migrations[index]?.hash &&
					Number(migration.created_at) === migrations[index]?.folderMillis
			)
		) {
			throw new Error(
				`Dataset ${kind} migration history is not a prefix of this checkout. Update the checkout or obtain a compatible dataset.`
			);
		}
		const tables = new Map<string, Row[]>();
		for (const [key, count] of Object.entries(manifest.counts)) {
			const prefix = `juno_${kind}.`;
			if (!key.startsWith(prefix)) continue;
			const table = key.slice(prefix.length);
			if (!allowedTables[kind].includes(table))
				throw new Error(`Dataset table is not allowed: ${key}.`);
			const rows: Row[] = verifiedRead(`data/juno_${kind}/${table}.jsonl`)
				.split('\n')
				.filter((line) => line.trim())
				.map((line) => parseDatasetJson<Row>(line, `data/juno_${kind}/${table}.jsonl`));
			if (rows.length !== count) throw new Error(`Dataset row count mismatch: ${key}.`);
			tables.set(table, rows);
		}
		return { kind, folder, migrations: schema.migrations, tables };
	});
	// These references cross databases (or polymorphic subjects), so Postgres cannot enforce them.
	const control = databases[0].tables;
	const organization = databases[1].tables;
	const users = new Set((control.get('user') ?? []).map((row) => row.id));
	const organizations = new Set((control.get('organization') ?? []).map((row) => row.id));
	const members = new Map((control.get('member') ?? []).map((row) => [row.id, row]));
	for (const database of databases) {
		for (const [table, rows] of database.tables) {
			for (const row of rows) {
				if ('organization_id' in row && !organizations.has(row.organization_id)) {
					throw new Error(`Unresolved dataset organization in ${table}.`);
				}
				for (const key of ['moderated_by_user_id', 'granted_by_user_id', 'revoked_by_user_id']) {
					if (row[key] && !users.has(row[key]))
						throw new Error(`Unresolved dataset actor in ${table}.`);
				}
				if (row.member_id && members.get(row.member_id)?.organization_id !== row.organization_id) {
					throw new Error(`Unresolved dataset membership in ${table}.`);
				}
			}
		}
	}
	for (const row of organization.get('conversation_card_submission') ?? []) {
		const table = row.subject_type === 'statement' ? 'statement' : 'conversation_flow_card';
		if (
			!(organization.get(table) ?? []).some(
				(subject) =>
					subject.id === row.subject_id &&
					subject.organization_id === row.organization_id &&
					subject.conversation_id === row.conversation_id
			)
		) {
			throw new Error('Unresolved dataset submission subject.');
		}
	}
	return { fingerprint: sha256(manifestBytes), databases };
}

type DatasetDatabase = ReturnType<typeof readDataset>['databases'][number];

async function restore(sql: postgres.Sql, database: DatasetDatabase, fingerprint: string) {
	// Reuse Drizzle's migrator with a prefix journal; never execute DDL from the archive.
	const baseline = mkdtempSync(join(tmpdir(), 'juno-dataset-migrations-'));
	try {
		const journal = JSON.parse(readFileSync(join(database.folder, 'meta/_journal.json'), 'utf8'));
		journal.entries = journal.entries.slice(0, database.migrations.length);
		mkdirSync(join(baseline, 'meta'));
		writeFileSync(join(baseline, 'meta/_journal.json'), JSON.stringify(journal));
		for (const entry of journal.entries)
			cpSync(join(database.folder, `${entry.tag}.sql`), join(baseline, `${entry.tag}.sql`));
		await migrate(drizzle(sql), { migrationsFolder: baseline });
	} finally {
		rmSync(baseline, { recursive: true, force: true });
	}
	await sql.begin(async (tx) => {
		// Drop/revalidate FKs transactionally to handle cycles and immutable merge histories.
		// Other constraints stay active. User triggers must not generate new history or numbers.
		const constraints = await tx.unsafe<
			{ table_name: string; name: string; definition: string }[]
		>(`
			select c.conrelid::regclass::text as table_name, c.conname as name,
				pg_get_constraintdef(c.oid) as definition
			from pg_constraint c join pg_namespace n on n.oid = c.connamespace
			where n.nspname = 'public' and c.contype = 'f'
		`);
		for (const constraint of constraints) {
			await tx.unsafe(
				`ALTER TABLE ${constraint.table_name} DROP CONSTRAINT ${identifier(constraint.name)}`
			);
		}
		for (const [table, rows] of database.tables) {
			if (!rows.length) continue;
			const name = `public.${identifier(table)}`;
			await tx.unsafe(`ALTER TABLE ${name} DISABLE TRIGGER USER`);
			const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
			const selection = columns.map(identifier).join(', ');
			await tx.unsafe(
				`INSERT INTO ${name} (${selection}) SELECT ${selection} FROM jsonb_populate_recordset(NULL::${name}, $1::jsonb)`,
				[JSON.stringify(rows)]
			);
			await tx.unsafe(`ALTER TABLE ${name} ENABLE TRIGGER USER`);
		}
		for (const constraint of constraints) {
			await tx.unsafe(
				`ALTER TABLE ${constraint.table_name} ADD CONSTRAINT ${identifier(constraint.name)} ${constraint.definition}`
			);
		}
		await tx.unsafe('CREATE SCHEMA juno_development');
		await tx.unsafe(
			'CREATE TABLE juno_development.internal_dataset (fingerprint text PRIMARY KEY)'
		);
		await tx.unsafe('INSERT INTO juno_development.internal_dataset VALUES ($1)', [fingerprint]);
	});
}

/** Restore once into empty local databases; subsequent runs only apply pending migrations. */
export async function setupInternalDataset(options: {
	datasetPath: string;
	controlUrl: string;
	organizationUrl: string;
	migrationsRoot?: string;
}) {
	const urls = [localDatabaseUrl(options.controlUrl), localDatabaseUrl(options.organizationUrl)];
	if (urls[0].pathname === urls[1].pathname)
		throw new Error('Control and organization targets must be different databases.');
	const dataset = readDataset(
		resolve(options.datasetPath),
		options.migrationsRoot ?? resolve(import.meta.dirname, '../drizzle')
	);
	const connections: postgres.Sql[] = [];
	try {
		const targets = [];
		// Preflight BOTH targets before restoring either; existing demo or developer data is never reset.
		for (const [index, url] of urls.entries()) {
			const adminUrl = new URL(url);
			adminUrl.pathname = '/postgres';
			const admin = postgres(adminUrl.toString(), { max: 1, onnotice: () => {} });
			try {
				const name = url.pathname.slice(1);
				const exists = await admin`SELECT 1 FROM pg_database WHERE datname = ${name}`;
				if (!exists.length) await admin.unsafe(`CREATE DATABASE ${identifier(name)}`);
			} finally {
				await admin.end();
			}
			const sql = postgres(url.toString(), { max: 1, onnotice: () => {} });
			connections.push(sql);
			const [receipt] = await sql`SELECT to_regclass('juno_development.internal_dataset') AS name`;
			const imported = receipt.name
				? await sql`SELECT fingerprint FROM juno_development.internal_dataset`
				: [];
			if (
				receipt.name &&
				(imported.length !== 1 || imported[0].fingerprint !== dataset.fingerprint)
			) {
				throw new Error(
					'Target contains a different internal dataset. Use a fresh local database pair.'
				);
			}
			if (!receipt.name) {
				const tables =
					await sql`SELECT 1 FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema') LIMIT 1`;
				if (tables.length)
					throw new Error(
						'Target is not empty. Use fresh local database URLs; no existing data was overwritten.'
					);
			}
			const database = dataset.databases[index];
			if (receipt.name) {
				const history = await sql<
					Migration[]
				>`SELECT hash, created_at FROM drizzle.__drizzle_migrations ORDER BY created_at`;
				const local = readMigrationFiles({ migrationsFolder: database.folder });
				if (
					history.length < database.migrations.length ||
					!history.every(
						(entry, i) =>
							entry.hash === local[i]?.hash && Number(entry.created_at) === local[i]?.folderMillis
					)
				) {
					throw new Error(
						'Target migration history differs from this checkout. No downgrade or history rewrite is allowed.'
					);
				}
			}
			targets.push({ sql, database, imported: Boolean(receipt.name) });
		}
		for (const target of targets) {
			if (!target.imported) {
				console.log(
					`[internal dataset] restoring ${target.database.kind} at migration ${target.database.migrations.length}`
				);
				await restore(target.sql, target.database, dataset.fingerprint);
			}
			await migrate(drizzle(target.sql), { migrationsFolder: target.database.folder });
			console.log(
				`[internal dataset] ${target.database.kind} is up to date${target.imported ? ' (existing data preserved)' : ''}`
			);
		}
	} catch (error) {
		// Postgres error details may contain entire private rows. Never attach or print the original.
		const message =
			error instanceof postgres.PostgresError
				? `Internal dataset database error (${error.code}); private row details omitted.`
				: error instanceof DrizzleQueryError
					? 'Internal dataset migration failed; private query details omitted.'
					: error instanceof Error
						? error.message
						: 'Internal dataset setup failed.';
		// eslint-disable-next-line preserve-caught-error -- Intentionally omit private Postgres detail/query/parameters.
		throw new Error(message);
	} finally {
		await Promise.all(connections.map((sql) => sql.end()));
	}
}
