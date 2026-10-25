import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import postgres from 'postgres';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	defaultStagingSshHost,
	formatSqlCsv,
	formatSqlRows,
	joinSqlQuery,
	outputSqlRows,
	parsePsqlCsv,
	parseSqlDatabase,
	resolveLocalUrl,
	resolveSqlOutputOptions,
	resolveSqlTarget,
	resolveStagingSsh,
	runSqlCommand,
	sanitizeSqlError,
	shellQuote,
	stagingDiscoverCommand
} from './dev-cli-sql';

vi.mock('postgres', () => ({ default: vi.fn() }));

const tempRoots: string[] = [];
const tempRoot = () => {
	const root = mkdtempSync(join(tmpdir(), 'juno-sql-'));
	tempRoots.push(root);
	return root;
};

afterEach(() => {
	vi.restoreAllMocks();
	for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('sql CLI targeting', () => {
	it('defaults to local and rejects mixed environment flags', () => {
		expect(resolveSqlTarget({})).toBe('local');
		expect(resolveSqlTarget({ staging: true })).toBe('staging');
		expect(() => resolveSqlTarget({ local: true, staging: true })).toThrow(
			'Choose only one of --local or --staging.'
		);
	});

	it('defaults to the organization database', () => {
		expect(parseSqlDatabase(undefined)).toBe('organization');
		expect(parseSqlDatabase('control')).toBe('control');
		expect(() => parseSqlDatabase('hatchet')).toThrow('control or organization');
	});

	it('does not duplicate a quoted SQL statement', () => {
		const query = 'select count(*) as conversations from conversation';
		expect(joinSqlQuery(query, [query])).toBe(query);
		expect(joinSqlQuery('select', ['1'])).toBe('select 1');
	});
});

describe('sql connection resolution', () => {
	it('uses local defaults when no env file is present', () => {
		expect(
			resolveLocalUrl({
				rootDir: tempRoot(),
				database: 'organization',
				env: {}
			})
		).toEqual({
			url: 'postgres://juno:juno@127.0.0.1:5432/juno_organization',
			source: 'local default'
		});
	});

	it('uses the larrisa SSH host for staging by default', () => {
		expect(resolveStagingSsh(tempRoot(), undefined, {})).toEqual({
			host: defaultStagingSshHost,
			role: 'juno_readonly'
		});
		expect(resolveStagingSsh(tempRoot(), 'other-host', {})).toEqual({
			host: 'other-host',
			role: 'juno_readonly'
		});
	});

	it('quotes remote shell arguments', () => {
		expect(shellQuote("juno'readonly")).toBe(`'juno'\\''readonly'`);
		expect(stagingDiscoverCommand()).toContain('label=coolify.resourceName=juno');
	});
});

describe('sql output', () => {
	it('validates formats and strict positive output bounds while preserving --json', () => {
		expect(resolveSqlOutputOptions({ json: false })).toEqual({ format: 'table', maxRows: 1000 });
		expect(resolveSqlOutputOptions({ json: true })).toEqual({ format: 'json', maxRows: 1000 });
		expect(resolveSqlOutputOptions({ json: false, format: 'csv', maxRows: '2' })).toEqual({
			format: 'csv',
			maxRows: 2
		});
		expect(() => resolveSqlOutputOptions({ json: false, format: 'xml' })).toThrow('--format');
		expect(() => resolveSqlOutputOptions({ json: true, format: 'csv' })).toThrow('--json');
		for (const maxRows of ['0', '-1', '1.5', '2junk', '', 'Infinity', '9007199254740992']) {
			expect(() => resolveSqlOutputOptions({ json: false, maxRows })).toThrow('--max-rows');
		}
	});

	it('escapes CSV headers, quotes, commas, CR, LF and structured cells', () => {
		const rows = [{ 'a,b': 'say "hi"\r\nnext', empty: null, object: { a: 1 }, big: 2n }];
		expect(formatSqlCsv(rows)).toBe('"a,b",empty,object,big\n"say ""hi""\r\nnext",,"{""a"":1}",2');
		expect(parsePsqlCsv(`${formatSqlCsv(rows)}\n`)).toEqual([
			{ 'a,b': 'say "hi"\r\nnext', empty: '', object: '{"a":1}', big: '2' }
		]);
		expect(parsePsqlCsv('value\ntrailing spaces  \n')).toEqual([{ value: 'trailing spaces  ' }]);
		expect(formatSqlCsv([])).toBe('');
	});

	it('writes only bounded data to a file and reports truncation separately', () => {
		const root = tempRoot();
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const result = outputSqlRows(
			[{ id: 1 }, { id: 2 }],
			{
				json: false,
				format: 'csv',
				maxRows: '1',
				output: 'exports/rows.csv'
			},
			root
		);
		expect(result).toEqual({
			rowCount: 1,
			totalRows: 2,
			truncated: true,
			output: join(root, 'exports/rows.csv')
		});
		expect(readFileSync(result.output!, 'utf8')).toBe('id\n1\n');
		expect(log).not.toHaveBeenCalled();
		expect(error).toHaveBeenCalledWith(
			expect.stringContaining('Truncated output: showing 1 of 2 rows')
		);
	});

	it('keeps JSON stdout clean and handles exact bounds and empty results', () => {
		const log = vi.spyOn(console, 'log').mockImplementation(() => {});
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		expect(outputSqlRows([{ id: 2n }], { json: true, maxRows: '1' }, tempRoot())).toEqual({
			rowCount: 1,
			totalRows: 1,
			truncated: false
		});
		expect(log).toHaveBeenLastCalledWith('[{"id":"2"}]');
		expect(outputSqlRows([], { json: true }, tempRoot()).truncated).toBe(false);
		expect(log).toHaveBeenLastCalledWith('[]');
		expect(error).not.toHaveBeenCalled();
	});

	it('executes local SQL unchanged and closes the connection after file output', async () => {
		const unsafe = vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]);
		const end = vi.fn().mockResolvedValue(undefined);
		vi.mocked(postgres).mockReturnValue({ unsafe, end } as unknown as postgres.Sql);
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const root = tempRoot();
		const query = 'update example set value = 1 returning id;';
		const result = await runSqlCommand(
			{
				database: 'control',
				target: 'local',
				json: true,
				maxRows: '1',
				output: 'rows.json',
				query
			},
			root,
			{}
		);
		expect(unsafe).toHaveBeenCalledExactlyOnceWith(query);
		expect(result).toMatchObject({ rowCount: 1, totalRows: 2, truncated: true });
		expect(JSON.parse(readFileSync(join(root, 'rows.json'), 'utf8'))).toEqual([{ id: 1 }]);
		expect(end).toHaveBeenCalledExactlyOnceWith({ timeout: 1 });
	});

	it('formats tables, CSV, and redacted errors', () => {
		expect(
			formatSqlRows([
				{ slug: 'media', count: '2' },
				{ slug: 'complete-voting-showcase', count: '10' }
			])
		).toBe(
			[
				'slug                      count',
				'------------------------  -----',
				'media                     2    ',
				'complete-voting-showcase  10   ',
				'(2 rows)'
			].join('\n')
		);
		expect(parsePsqlCsv('slug,count\nmedia,2\n"a,b",3\n')).toEqual([
			{ slug: 'media', count: '2' },
			{ slug: 'a,b', count: '3' }
		]);
		expect(sanitizeSqlError(new Error('postgres://juno:secret@db/juno')).message).toBe(
			'postgres://***@db/juno'
		);
	});
});
