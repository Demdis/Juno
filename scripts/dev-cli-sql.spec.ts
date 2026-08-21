import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	defaultStagingSshHost,
	formatSqlRows,
	joinSqlQuery,
	parsePsqlCsv,
	parseSqlDatabase,
	resolveLocalUrl,
	resolveSqlTarget,
	resolveStagingSsh,
	sanitizeSqlError,
	shellQuote,
	stagingDiscoverCommand
} from './dev-cli-sql';

const tempRoot = () => mkdtempSync(join(tmpdir(), 'juno-sql-'));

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
