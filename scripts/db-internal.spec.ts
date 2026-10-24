import { createHash, randomUUID } from 'node:crypto';
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import postgres from 'postgres';
import { afterEach, describe, expect, it } from 'vitest';
import {
	downloadInternalDataset,
	resolveDevelopmentDataset,
	setupInternalDataset
} from './db-internal';

const scratch: string[] = [];
const databases: URL[] = [];
const servers: Server[] = [];
const testPostgres = process.env.JUNO_INTERNAL_TEST_POSTGRES_URL;

describe('development dataset selection', () => {
	it('uses demo without credentials, and internal even with partial credentials', () => {
		expect(resolveDevelopmentDataset({})).toEqual({
			mode: 'demo',
			controlUrl: 'postgres://juno:juno@127.0.0.1:5432/juno_control',
			organizationUrl: 'postgres://juno:juno@127.0.0.1:5432/juno_organization'
		});
		expect(resolveDevelopmentDataset({ R2_URL: 'https://example.invalid' })).toEqual({
			mode: 'internal',
			controlUrl: 'postgres://juno:juno@127.0.0.1:5432/juno_internal_control',
			organizationUrl: 'postgres://juno:juno@127.0.0.1:5432/juno_internal_organization'
		});
	});

	it('honors an explicit choice and maps only the standard database names', () => {
		expect(resolveDevelopmentDataset({ JUNO_DEV_DATASET: 'internal' }).mode).toBe('internal');
		expect(
			resolveDevelopmentDataset({
				JUNO_DEV_DATASET: 'demo',
				R2_URL: 'https://example.invalid',
				CONTROL_DATABASE_URL: 'postgres://juno:juno@localhost:5432/juno_internal_control',
				ORGANIZATION_DATABASE_URL: 'postgres://juno:juno@localhost:5432/custom_organization'
			})
		).toEqual({
			mode: 'demo',
			controlUrl: 'postgres://juno:juno@localhost:5432/juno_control',
			organizationUrl: 'postgres://juno:juno@localhost:5432/custom_organization'
		});
		expect(() => resolveDevelopmentDataset({ JUNO_DEV_DATASET: 'typo' })).toThrow(
			'JUNO_DEV_DATASET'
		);
	});
});

afterEach(async () => {
	await Promise.all(
		servers.splice(0).map(
			(server) =>
				new Promise<void>((resolve, reject) => {
					server.close((error) => (error ? reject(error) : resolve()));
				})
		)
	);
	for (const url of databases.splice(0)) {
		const name = url.pathname.slice(1);
		url.pathname = '/postgres';
		const sql = postgres(url.toString(), { onnotice: () => {} });
		try {
			await sql.unsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
		} finally {
			await sql.end();
		}
	}
	for (const path of scratch.splice(0)) rmSync(path, { recursive: true, force: true });
});

function fixture() {
	const root = mkdtempSync(join(tmpdir(), 'juno-internal-test-'));
	scratch.push(root);
	const datasetPath = join(root, 'dataset');
	const migrationsRoot = join(root, 'migrations');
	const files: Record<string, { sha256: string; bytes: number }> = {};
	const counts: Record<string, number> = {};
	const write = (path: string, content: string) => {
		mkdirSync(join(datasetPath, path, '..'), { recursive: true });
		writeFileSync(join(datasetPath, path), content);
		files[path] = {
			sha256: createHash('sha256').update(content).digest('hex'),
			bytes: Buffer.byteLength(content)
		};
	};
	const baseline = {
		control: 'CREATE TABLE organization (id text PRIMARY KEY, name text NOT NULL);',
		organization: `CREATE TABLE organization_state (organization_id text PRIMARY KEY);
			CREATE TABLE conversation (id text PRIMARY KEY, organization_id text NOT NULL
				REFERENCES organization_state(organization_id), title text NOT NULL);`
	};
	for (const kind of ['control', 'organization'] as const) {
		const folder = join(migrationsRoot, kind);
		mkdirSync(join(folder, 'meta'), { recursive: true });
		writeFileSync(join(folder, '0000_initial.sql'), baseline[kind]);
		writeFileSync(
			join(folder, 'meta/_journal.json'),
			JSON.stringify({
				entries: [{ tag: '0000_initial', when: 100, breakpoints: true }]
			})
		);
		write(
			`schema/juno_${kind}.json`,
			JSON.stringify({
				migrations: [
					{ created_at: 100, hash: createHash('sha256').update(baseline[kind]).digest('hex') }
				]
			})
		);
	}
	const rows = {
		'juno_control.organization': [{ id: 'org_example', name: 'Example organization' }],
		// Deliberately put a referencing table before its dependency.
		'juno_organization.conversation': [
			{ id: 'conversation_example', organization_id: 'org_example', title: 'Original discussion' }
		],
		'juno_organization.organization_state': [{ organization_id: 'org_example' }]
	};
	for (const [key, values] of Object.entries(rows)) {
		const [db, table] = key.split('.');
		write(`data/${db}/${table}.jsonl`, values.map((row) => JSON.stringify(row)).join('\n'));
		counts[key] = values.length;
	}
	writeFileSync(
		join(datasetPath, 'manifest.json'),
		JSON.stringify({ format_version: 1, files, counts })
	);
	return { datasetPath, migrationsRoot };
}

function localTargets() {
	const urls = ['control', 'organization'].map((kind) => {
		const url = new URL(testPostgres!);
		if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || url.search) {
			throw new Error('Integration tests require local Postgres.');
		}
		url.pathname = `/juno_test_internal_${kind}_${randomUUID().replaceAll('-', '')}`;
		databases.push(new URL(url));
		return url.toString();
	});
	return { controlUrl: urls[0], organizationUrl: urls[1] };
}

async function r2Response(body: string, status = 200) {
	const server = createServer((request, response) => {
		if (
			new URL(request.url!, 'http://localhost').pathname !== '/dataset-bucket/fixture.tar.gz' ||
			!request.headers.authorization?.startsWith('AWS4-HMAC-SHA256 ')
		) {
			response.writeHead(403).end();
			return;
		}
		response.writeHead(status, {
			'content-type': status === 200 ? 'application/gzip' : 'application/xml'
		});
		response.end(body);
	});
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	const root = mkdtempSync(join(tmpdir(), 'juno-download-test-'));
	scratch.push(root);
	return {
		env: {
			R2_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
			R2_ACCESS_KEY_ID: 'test-access-key',
			R2_SECRET_ACCESS_KEY: 'test-secret-key'
		},
		path: join(root, 'internal.tar.gz'),
		bucket: 'dataset-bucket',
		key: 'fixture.tar.gz'
	};
}

describe('internal dataset download', () => {
	it('downloads a pinned object privately and reuses its cache without credentials', async () => {
		const body = 'representative archive fixture';
		const options = {
			...(await r2Response(body)),
			expectedSha256: createHash('sha256').update(body).digest('hex')
		};
		expect(await downloadInternalDataset(options)).toBe(options.path);
		expect(readFileSync(options.path, 'utf8')).toBe(body);
		expect(statSync(options.path).mode & 0o777).toBe(0o600);
		expect(await downloadInternalDataset({ ...options, env: {} })).toBe(options.path);
		expect(readFileSync(options.path, 'utf8')).toBe(body);
	});

	it('rejects a substituted object without replacing the existing cache', async () => {
		const options = {
			...(await r2Response('substituted archive')),
			expectedSha256: createHash('sha256').update('required archive').digest('hex')
		};
		writeFileSync(options.path, 'previous cache');
		await expect(downloadInternalDataset(options)).rejects.toThrow('SHA-256 mismatch');
		expect(readFileSync(options.path, 'utf8')).toBe('previous cache');
	});

	it('reports failed authorization without retaining a partial file or private response details', async () => {
		const options = {
			...(await r2Response(
				'<Error><Code>AccessDenied</Code><Message>private response detail</Message></Error>',
				403
			)),
			expectedSha256: 'unused'
		};
		const error = await downloadInternalDataset(options).catch((error: Error) => error);
		expect(error).toBeInstanceOf(Error);
		expect((error as Error).message).toContain('403');
		expect(String(error)).not.toContain('private response detail');
		expect((error as Error).cause).toBeUndefined();
		expect(existsSync(options.path)).toBe(false);
	});
});

describe('internal dataset setup', () => {
	it.each([
		'postgres://user:password@production.example/db',
		'postgres://user:password@localhost/db?host=production.example',
		'postgres://user:password@127.0.0.1/postgres'
	])(
		'refuses non-development targets before reading data or connecting: %s',
		async (controlUrl) => {
			await expect(
				setupInternalDataset({
					datasetPath: '/missing-dataset',
					controlUrl,
					organizationUrl: 'postgres://user:password@127.0.0.1/local_organization'
				})
			).rejects.toThrow('local Postgres');
		}
	);

	it('rejects corrupted files before opening a database', async () => {
		const data = fixture();
		writeFileSync(
			join(data.datasetPath, 'data/juno_control/organization.jsonl'),
			'{"id":"tampered"}'
		);
		await expect(
			setupInternalDataset({
				...data,
				controlUrl: 'postgres://localhost:1/local_control',
				organizationUrl: 'postgres://localhost:1/local_organization'
			})
		).rejects.toThrow('checksum mismatch');
	});

	it('rejects rewritten historical migrations before opening a database', async () => {
		const data = fixture();
		writeFileSync(join(data.migrationsRoot, 'control/0000_initial.sql'), 'SELECT 1;');
		await expect(
			setupInternalDataset({
				...data,
				controlUrl: 'postgres://localhost:1/local_control',
				organizationUrl: 'postgres://localhost:1/local_organization'
			})
		).rejects.toThrow('not a prefix');
	});

	it('refuses authentication state even when it is listed in the manifest', async () => {
		const data = fixture();
		const path = join(data.datasetPath, 'manifest.json');
		const manifest = JSON.parse(readFileSync(path, 'utf8'));
		manifest.counts['juno_control.account'] = 1;
		writeFileSync(path, JSON.stringify(manifest));
		await expect(
			setupInternalDataset({
				...data,
				controlUrl: 'postgres://localhost:1/local_control',
				organizationUrl: 'postgres://localhost:1/local_organization'
			})
		).rejects.toThrow('Dataset table is not allowed: juno_control.account');
	});

	it.skipIf(!testPostgres)(
		'restores at the old schema, migrates populated rows, and preserves edits on upgrades',
		async () => {
			const data = fixture();
			const targets = localTargets();
			const folder = join(data.migrationsRoot, 'organization');
			const journal = JSON.parse(readFileSync(join(folder, 'meta/_journal.json'), 'utf8'));
			journal.entries.push({ tag: '0001_summary', when: 200, breakpoints: true });
			writeFileSync(
				join(folder, '0001_summary.sql'),
				`ALTER TABLE conversation ADD COLUMN summary text;
			UPDATE conversation SET summary = 'migrated:' || title;
			ALTER TABLE conversation ALTER COLUMN summary SET NOT NULL;`
			);
			writeFileSync(join(folder, 'meta/_journal.json'), JSON.stringify(journal));
			await setupInternalDataset({ ...data, ...targets });
			const sql = postgres(targets.organizationUrl);
			try {
				expect(await sql`SELECT title, summary FROM conversation`).toEqual([
					{ title: 'Original discussion', summary: 'migrated:Original discussion' }
				]);
				await sql`UPDATE conversation SET title = 'Local edit'`;
				journal.entries.push({ tag: '0002_note', when: 300, breakpoints: true });
				writeFileSync(
					join(folder, '0002_note.sql'),
					"ALTER TABLE conversation ADD COLUMN note text NOT NULL DEFAULT 'new migration';"
				);
				writeFileSync(join(folder, 'meta/_journal.json'), JSON.stringify(journal));
				await setupInternalDataset({ ...data, ...targets });
				expect(await sql`SELECT title, summary, note FROM conversation`).toEqual([
					{ title: 'Local edit', summary: 'migrated:Original discussion', note: 'new migration' }
				]);
				journal.entries.pop();
				writeFileSync(join(folder, 'meta/_journal.json'), JSON.stringify(journal));
				await expect(setupInternalDataset({ ...data, ...targets })).rejects.toThrow('No downgrade');
			} finally {
				await sql.end();
			}
		}
	);

	it.skipIf(!testPostgres)(
		'refuses populated targets without modifying either database',
		async () => {
			const data = fixture();
			const targets = localTargets();
			const url = new URL(targets.organizationUrl);
			const name = url.pathname.slice(1);
			url.pathname = '/postgres';
			const admin = postgres(url.toString());
			try {
				await admin.unsafe(`CREATE DATABASE "${name}"`);
			} finally {
				await admin.end();
			}
			const sql = postgres(targets.organizationUrl);
			try {
				await sql`CREATE TABLE local_work (body text)`;
				await sql`INSERT INTO local_work VALUES ('keep me')`;
				await expect(setupInternalDataset({ ...data, ...targets })).rejects.toThrow(
					'Target is not empty'
				);
				expect(await sql`SELECT body FROM local_work`).toEqual([{ body: 'keep me' }]);
				const control = postgres(targets.controlUrl);
				try {
					expect(
						(await control`SELECT to_regclass('public.organization') AS name`)[0].name
					).toBeNull();
				} finally {
					await control.end();
				}
			} finally {
				await sql.end();
			}
		}
	);
});
