import { spawn, spawnSync, type SpawnSyncOptions } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { stdin as stdinStream, stdout as stdoutStream } from 'node:process';
import { dirname, resolve } from 'node:path';
import postgres from 'postgres';

export type SqlDatabase = 'control' | 'organization';
export type SqlTarget = 'local' | 'staging';
export type SqlFormat = 'table' | 'json' | 'csv';

export interface SqlCommandOptions {
	database: SqlDatabase;
	target: SqlTarget;
	json: boolean;
	format?: string;
	output?: string;
	maxRows?: string;
	file?: string;
	query?: string;
	sshHost?: string;
	installReadonlyRole?: boolean;
}

export const defaultStagingSshHost = 'larrisa';
export const defaultReadonlyRole = 'juno_readonly';
export const defaultSqlMaxRows = 1000;

export interface SqlOutputResult {
	rowCount: number;
	totalRows: number;
	truncated: boolean;
	output?: string;
}

export const resolveSqlOutputOptions = (
	options: Pick<SqlCommandOptions, 'json' | 'format' | 'maxRows'>
): { format: SqlFormat; maxRows: number } => {
	const format = options.format ?? (options.json ? 'json' : 'table');
	if (format !== 'table' && format !== 'json' && format !== 'csv') {
		throw new Error('--format must be table, json, or csv.');
	}
	if (options.json && format !== 'json') {
		throw new Error('--json cannot be combined with a non-JSON --format.');
	}
	const maxRows = options.maxRows === undefined ? defaultSqlMaxRows : Number(options.maxRows);
	if (
		(options.maxRows !== undefined && !/^\d+$/.test(options.maxRows)) ||
		!Number.isSafeInteger(maxRows) ||
		maxRows < 1
	) {
		throw new Error('--max-rows must be a positive safe integer.');
	}
	return { format, maxRows };
};

export const stagingPostgresFilters = [
	'label=coolify.resourceName=juno',
	'label=com.docker.compose.service=postgres'
];

const localDefaults: Record<SqlDatabase, string> = {
	control: 'postgres://juno:juno@127.0.0.1:5432/juno_control',
	organization: 'postgres://juno:juno@127.0.0.1:5432/juno_organization'
};

const databaseNames: Record<SqlDatabase, string> = {
	control: 'juno_control',
	organization: 'juno_organization'
};

export const parseEnvFile = (path: string): Record<string, string> => {
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
		if (!match) continue;
		values[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
	}
	return values;
};

const loadOptionalEnvFile = (path: string): Record<string, string> => {
	if (!existsSync(path)) return {};
	return parseEnvFile(path);
};

export const joinSqlQuery = (query: string | undefined, rest: string[]): string | undefined => {
	const parts = [query, ...rest.filter((part) => part !== query)].filter((part): part is string =>
		Boolean(part)
	);
	const joined = parts.join(' ').trim();
	return joined || undefined;
};

export const resolveSqlTarget = (flags: { local?: boolean; staging?: boolean }): SqlTarget => {
	if (flags.local && flags.staging) {
		throw new Error('Choose only one of --local or --staging.');
	}
	return flags.staging ? 'staging' : 'local';
};

export const parseSqlDatabase = (value: string | undefined): SqlDatabase => {
	const database = value ?? 'organization';
	if (database === 'control' || database === 'organization') return database;
	throw new Error('Database must be control or organization.');
};

export const shellQuote = (value: string): string => `'${value.replace(/'/g, `'\\''`)}'`;

export const resolveStagingSsh = (
	rootDir: string,
	sshHostFlag?: string,
	env: NodeJS.ProcessEnv = process.env
): { host: string; role: string } => {
	const file = loadOptionalEnvFile(resolve(rootDir, '.env.staging'));
	return {
		host: sshHostFlag || env.JUNO_STAGING_SSH_HOST || file.SSH_HOST || defaultStagingSshHost,
		role: file.POSTGRES_READONLY_USER || defaultReadonlyRole
	};
};

export const resolveLocalUrl = (input: {
	rootDir: string;
	database: SqlDatabase;
	env?: NodeJS.ProcessEnv;
}): { url: string; source: string } => {
	const env = input.env ?? process.env;
	const fromEnv =
		input.database === 'control' ? env.CONTROL_DATABASE_URL : env.ORGANIZATION_DATABASE_URL;
	if (fromEnv) return { url: fromEnv, source: 'environment' };
	const devVars = loadOptionalEnvFile(resolve(input.rootDir, '.dev.vars'));
	const fromFile =
		input.database === 'control' ? devVars.CONTROL_DATABASE_URL : devVars.ORGANIZATION_DATABASE_URL;
	return {
		url: fromFile ?? localDefaults[input.database],
		source: fromFile ? '.dev.vars' : 'local default'
	};
};

export const sanitizeSqlError = (error: unknown): Error => {
	const message = error instanceof Error ? error.message : String(error);
	return new Error(
		message
			.replace(/postgres:\/\/[^@\s]+@/g, 'postgres://***@')
			.replace(/Password=[^\s]+/g, 'Password=***')
	);
};

const stringifyCell = (value: unknown): string => {
	if (value === null || value === undefined) return '';
	if (value instanceof Date) return value.toISOString();
	if (typeof value === 'bigint') return value.toString();
	if (typeof value === 'object') return JSON.stringify(value);
	return String(value);
};

export const formatSqlRows = (rows: Record<string, unknown>[]): string => {
	if (rows.length === 0) return '(0 rows)';
	const columns = Object.keys(rows[0]);
	const cells = rows.map((row) => columns.map((column) => stringifyCell(row[column])));
	const widths = columns.map((column, index) =>
		cells.reduce((width, row) => Math.max(width, row[index].length), column.length)
	);
	const line = (values: string[]) =>
		values.map((value, index) => value.padEnd(widths[index])).join('  ');
	return [
		line(columns),
		line(widths.map((width) => '-'.repeat(width))),
		...cells.map((row) => line(row)),
		`(${rows.length} ${rows.length === 1 ? 'row' : 'rows'})`
	].join('\n');
};

export const serializeSqlValue = (value: unknown): unknown => {
	if (typeof value === 'bigint') return value.toString();
	if (value instanceof Date) return value.toISOString();
	return value;
};

export const parsePsqlCsv = (text: string): Record<string, unknown>[] => {
	const rows = parseCsv(text.replace(/\r?\n$/, ''));
	if (rows.length <= 1) return [];
	const [header, ...body] = rows;
	return body.map((row) => {
		const encoded: Record<string, unknown> = {};
		for (const [index, column] of header.entries()) encoded[column] = row[index] ?? '';
		return encoded;
	});
};

const parseCsv = (text: string): string[][] => {
	if (!text) return [];
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = '';
	let quoted = false;
	for (let index = 0; index < text.length; index += 1) {
		const char = text[index];
		if (quoted) {
			if (char === '"') {
				if (text[index + 1] === '"') {
					cell += '"';
					index += 1;
				} else quoted = false;
			} else cell += char;
			continue;
		}
		if (char === '"') quoted = true;
		else if (char === ',') {
			row.push(cell);
			cell = '';
		} else if (char === '\n') {
			row.push(cell);
			rows.push(row);
			row = [];
			cell = '';
		} else if (char !== '\r') cell += char;
	}
	row.push(cell);
	rows.push(row);
	return rows;
};

export const formatSqlCsv = (rows: Record<string, unknown>[]): string => {
	if (rows.length === 0) return '';
	const columns = Object.keys(rows[0]);
	const escape = (value: unknown): string => {
		const cell = stringifyCell(value);
		return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
	};
	return [
		columns.map(escape).join(','),
		...rows.map((row) => columns.map((key) => escape(row[key])).join(','))
	].join('\n');
};

// This bounds output only. Execute the original SQL unchanged, including local writes.
// Callers needing a database-side bound should put an appropriate LIMIT in their SQL.
export const outputSqlRows = (
	rows: Record<string, unknown>[],
	options: Pick<SqlCommandOptions, 'json' | 'format' | 'maxRows' | 'output'>,
	rootDir: string
): SqlOutputResult => {
	const { format, maxRows } = resolveSqlOutputOptions(options);
	const visible = rows.slice(0, maxRows);
	const result: SqlOutputResult = {
		rowCount: visible.length,
		totalRows: rows.length,
		truncated: rows.length > maxRows
	};
	const text =
		format === 'json'
			? JSON.stringify(visible, (_key, value) => serializeSqlValue(value))
			: format === 'csv'
				? formatSqlCsv(visible)
				: formatSqlRows(visible);
	if (options.output) {
		result.output = resolve(rootDir, options.output);
		mkdirSync(dirname(result.output), { recursive: true });
		writeFileSync(result.output, `${text}\n`, { mode: 0o600 });
		console.error(`Wrote ${result.rowCount} rows to ${result.output}.`);
	} else {
		console.log(text);
	}
	if (result.truncated) {
		console.error(
			`Truncated output: showing ${result.rowCount} of ${result.totalRows} rows (--max-rows ${maxRows}). SQL was executed unchanged; increase --max-rows or add a SQL LIMIT to the query.`
		);
	}
	return result;
};

const readStdin = async (): Promise<string> => {
	const chunks: Buffer[] = [];
	for await (const chunk of stdinStream) chunks.push(Buffer.from(chunk));
	return Buffer.concat(chunks).toString('utf8').trim();
};

const loadQuery = async (
	options: SqlCommandOptions,
	rootDir: string
): Promise<string | undefined> => {
	if (options.file && options.query) {
		throw new Error('Provide either a SQL statement or --file, not both.');
	}
	if (options.file) {
		const path = resolve(rootDir, options.file);
		if (!existsSync(path)) throw new Error(`SQL file not found: ${options.file}`);
		return readFileSync(path, 'utf8').trim();
	}
	if (options.query) return options.query.trim();
	if (!stdinStream.isTTY) return readStdin();
};

const ssh = (args: string[], options: Omit<SpawnSyncOptions, 'encoding'> = {}) =>
	spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', ...args], {
		encoding: 'utf8',
		...options
	});

export const stagingDiscoverCommand = (filters: string[] = stagingPostgresFilters): string =>
	`docker ps ${filters.map((filter) => `--filter ${shellQuote(filter)}`).join(' ')} --format '{{.Names}}'`;

const discoverStagingContainer = (host: string): string => {
	const result = ssh([host, stagingDiscoverCommand()]);
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(
			result.stderr.trim() || `ssh ${host} failed to list the staging Postgres container.`
		);
	}
	const names = result.stdout
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean);
	if (names.length === 0) {
		throw new Error(`No Juno Postgres container found on ${host}.`);
	}
	if (names.length > 1) {
		throw new Error(`Multiple Juno Postgres containers found on ${host}: ${names.join(', ')}`);
	}
	return names[0];
};

const remotePsql = (input: {
	host: string;
	container: string;
	user: string;
	database: string;
	script: string;
}): string => {
	const remote = [
		'docker exec -i',
		`-e ${shellQuote('PGOPTIONS=-c default_transaction_read_only=on -c statement_timeout=15s')}`,
		shellQuote(input.container),
		'psql',
		'-U',
		shellQuote(input.user),
		'-d',
		shellQuote(input.database),
		'--no-psqlrc',
		'-v ON_ERROR_STOP=1',
		'-P pager=off',
		'--csv'
	].join(' ');
	const result = ssh([input.host, remote], {
		input: input.script.endsWith(';') ? input.script : `${input.script};`
	});
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(result.stderr.trim() || result.stdout.trim() || 'Staging psql failed.');
	}
	return result.stdout;
};

const installReadonlyRole = (host: string, container: string, rootDir: string): void => {
	const sqlPath = resolve(rootDir, 'scripts/postgres-readonly-role.sql');
	const remote = [
		'docker exec -i',
		shellQuote(container),
		'psql',
		'-U juno',
		'-d postgres',
		'--no-psqlrc',
		'-v ON_ERROR_STOP=1'
	].join(' ');
	const result = ssh([host, remote], { input: readFileSync(sqlPath, 'utf8') });
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(
			result.stderr.trim() || result.stdout.trim() || 'Failed to install juno_readonly.'
		);
	}
};

const connectLocal = (url: string) =>
	postgres(url, {
		prepare: false,
		max: 1,
		connect_timeout: 5,
		connection: { application_name: 'juno-dev-cli' }
	});

const runLocalStatement = async (
	sql: postgres.Sql,
	query: string,
	options: SqlCommandOptions,
	rootDir: string
): Promise<SqlOutputResult | void> => {
	const result = await sql.unsafe(query);
	if (Array.isArray(result)) {
		return outputSqlRows(result as Record<string, unknown>[], options, rootDir);
	}
	const count = (result as { count?: number }).count;
	if (resolveSqlOutputOptions(options).format === 'json')
		console.log(JSON.stringify({ ok: true, count: count ?? null }));
	else console.log(typeof count === 'number' ? `OK (${count})` : 'OK');
};

const attachStagingPsql = async (input: {
	host: string;
	container: string;
	user: string;
	database: string;
}): Promise<void> => {
	const remote = [
		'docker exec -it',
		`-e ${shellQuote('PGOPTIONS=-c default_transaction_read_only=on -c statement_timeout=15s')}`,
		shellQuote(input.container),
		'psql',
		'-U',
		shellQuote(input.user),
		'-d',
		shellQuote(input.database),
		'--no-psqlrc'
	].join(' ');
	await new Promise<void>((resolvePromise, reject) => {
		const child = spawn('ssh', ['-t', '-o', 'BatchMode=yes', input.host, remote], {
			stdio: 'inherit'
		});
		child.on('exit', (code) => {
			if (code === 0 || code === 130) resolvePromise();
			else reject(new Error(`ssh psql exited with ${code}`));
		});
		child.on('error', reject);
	});
};

export const runSqlCommand = async (
	options: SqlCommandOptions,
	rootDir: string,
	env: NodeJS.ProcessEnv = process.env
): Promise<SqlOutputResult | void> => {
	resolveSqlOutputOptions(options);
	if (options.installReadonlyRole && options.target !== 'staging') {
		throw new Error('--install-readonly-role requires --staging.');
	}
	if (options.target === 'staging') {
		const { host, role } = resolveStagingSsh(rootDir, options.sshHost, env);
		const container = discoverStagingContainer(host);
		if (options.installReadonlyRole) {
			console.error(`juno sql  staging  install juno_readonly  (${host} ${container})`);
			installReadonlyRole(host, container, rootDir);
			console.error('Installed juno_readonly on juno_control and juno_organization.');
			return;
		}
		const database = databaseNames[options.database];
		console.error(
			`juno sql  staging  ${options.database}  read-only  (${host} ${role}@${container})`
		);
		const query = await loadQuery(options, rootDir);
		if (query) {
			try {
				return outputSqlRows(
					parsePsqlCsv(remotePsql({ host, container, user: role, database, script: query })),
					options,
					rootDir
				);
			} catch (error) {
				throw sanitizeSqlError(error);
			}
		}
		if (!stdinStream.isTTY) {
			throw new Error('Provide a SQL statement, --file, or pipe SQL on stdin.');
		}
		if (options.output) throw new Error('--output requires a SQL statement, --file, or piped SQL.');
		await attachStagingPsql({ host, container, user: role, database });
		return;
	}

	const { url, source } = resolveLocalUrl({ rootDir, database: options.database, env });
	const query = await loadQuery(options, rootDir);
	console.error(`juno sql  local  ${options.database}  read-write  (${source})`);
	const sql = connectLocal(url);
	try {
		if (query) {
			try {
				return await runLocalStatement(sql, query, options, rootDir);
			} catch (error) {
				throw sanitizeSqlError(error);
			}
		}
		if (!stdinStream.isTTY) {
			throw new Error('Provide a SQL statement, --file, or pipe SQL on stdin.');
		}
		if (options.output) throw new Error('--output requires a SQL statement, --file, or piped SQL.');
		const rl = createInterface({ input: stdinStream, output: stdoutStream });
		try {
			console.error('Enter SQL, end with `;`. Ctrl-D to exit.');
			let buffer = '';
			while (true) {
				const line = await rl.question(buffer ? '... ' : `local/${options.database}> `);
				buffer += `${line}\n`;
				if (!buffer.trim().endsWith(';')) continue;
				const statement = buffer.trim();
				buffer = '';
				if (statement === ';') continue;
				try {
					await runLocalStatement(sql, statement, options, rootDir);
				} catch (error) {
					console.error(sanitizeSqlError(error).message);
				}
			}
		} catch (error) {
			if ((error as { name?: string }).name === 'AbortError') return;
			if (error instanceof Error && error.message === 'readline was closed') return;
		} finally {
			rl.close();
		}
	} finally {
		await sql.end({ timeout: 1 });
	}
};
