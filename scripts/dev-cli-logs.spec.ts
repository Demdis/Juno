import { appendFileSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCommand } from 'citty';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLogsCommand, createTraceCommand } from './dev-cli-logs';

let root: string;
let file: string;
let output: string[];

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'juno-cli-logs-'));
	mkdirSync(join(root, '.dev'));
	file = join(root, '.dev', 'logs.ndjson');
	output = [];
	vi.spyOn(console, 'log').mockImplementation((value) => output.push(String(value)));
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
	rmSync(root, { recursive: true, force: true });
});

function save(...entries: unknown[]) {
	writeFileSync(file, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
}
const logs = (...rawArgs: string[]) => runCommand(createLogsCommand(root), { rawArgs });
const rows = () => output.map((line) => JSON.parse(line));

describe('unified logs command', () => {
	it('preserves Juno filters, client precedence, latest limit, and ignores malformed records', async () => {
		save(
			{ source: 'server', level: 'error', requestId: 'r1' },
			...['first', 'last'].map((message) => ({
				source: 'client',
				level: 'info',
				capturedAt: '2026-10-25T10:00:00Z',
				request: { id: 'r1' },
				organization: { slug: 'demo' },
				client: { level: 'warn', service: 'web', userId: 'u1', path: '/admin/c', message }
			})),
			null,
			[],
			42
		);
		appendFileSync(file, 'broken\n{"incomplete":');
		await logs(
			'--source',
			'client',
			'--service',
			'web',
			'--level',
			'WARN',
			'--request',
			'r1',
			'--user',
			'u1',
			'--organization',
			'demo',
			'--route',
			'/admin',
			'--since',
			'2026-10-25T10:00:00Z',
			'--until',
			'2026-10-25T10:00:00Z',
			'--limit',
			'1',
			'--json'
		);
		expect(rows()).toHaveLength(1);
		expect(rows()[0].client.message).toBe('last');
	});

	it('combines repeated typed nested/has filters and case-insensitive regex', async () => {
		save(
			{ event: 'publish', outcome: { count: 2, ok: true, extra: null }, message: 'Ready' },
			{ event: 'publish', outcome: { count: '2', ok: true, extra: null }, message: 'Ready' },
			{ event: 'publish', outcome: { count: 2, ok: false }, message: 'Ready' }
		);
		await logs(
			'--field',
			'outcome.count=2',
			'--field',
			'outcome.ok=true',
			'--has',
			'outcome.extra',
			'--has',
			'message',
			'--event',
			'publish',
			'--grep',
			'READY',
			'--json'
		);
		expect(rows()).toEqual([
			{ event: 'publish', outcome: { count: 2, ok: true, extra: null }, message: 'Ready' }
		]);
		output.length = 0;
		await logs('--has', 'toString', '--json');
		expect(output).toEqual([]);
	});

	it('marks without a log file, shows the marker, and accepts relative and saved boundaries', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-10-25T10:00:00Z'));
		await logs('mark');
		output.length = 0;
		await logs('mark', '--show');
		expect(output).toEqual(['2026-10-25T10:00:00.000Z']);
		save(
			{ timestamp: '2026-10-25T09:59:59Z', event: 'old' },
			{ timestamp: '2026-10-25T10:00:00Z', event: 'marked' },
			{ timestamp: '2026-10-25T10:01:00Z', event: 'new' }
		);
		output.length = 0;
		await logs('--since', 'mark', '--until', '0s', '--json');
		expect(rows().map((row) => row.event)).toEqual(['marked']);
		output.length = 0;
		await logs('--since', '2s', '--until', 'mark', '--json');
		expect(rows().map((row) => row.event)).toEqual(['old', 'marked']);
	});

	it('counts the entire filtered population, not just the display limit', async () => {
		save(
			{ source: 'server', event: 'a', level: 'warn', outcome: { ok: true } },
			{ source: 'server', event: 'a', level: 'warn', outcome: { ok: true } },
			{ source: 'client', client: { action: 'b', level: 'error' }, outcome: { ok: false } }
		);
		await logs('--list', 'events', '--limit', '1', '--json');
		expect(rows()).toEqual([{ type: 'events', value: 'a', count: 2 }]);
		output.length = 0;
		await logs('--list', 'fields', '--source', 'server', '--json');
		expect(rows()).toContainEqual({ field: 'outcome.ok', count: 2, types: ['boolean'] });
		output.length = 0;
		await logs('--values', 'outcome.ok', '--json');
		expect(rows()).toEqual([
			{ field: 'outcome.ok', value: true, count: 2 },
			{ field: 'outcome.ok', value: false, count: 1 }
		]);
		for (const [list, expected] of [
			['sources', 'server'],
			['levels', 'warn']
		] as const) {
			output.length = 0;
			await logs('--list', list, '--json');
			expect(rows()).toContainEqual({ type: list, value: expected, count: 2 });
		}
	});

	it('redacts nested credentials and capability paths in every output mode and before regex', async () => {
		const capability = 'a'.repeat(64);
		save({
			message: `/ambassador-invite/${capability}`,
			credentials: { apiKey: 'private-value' },
			nested: [{ access_token: 'private-value' }],
			body: { private: 'private-value' }
		});
		for (const args of [
			['--json'],
			['--expand'],
			[],
			['--values', 'credentials', '--json'],
			['--values', 'nested', '--json'],
			['--list', 'events', '--json']
		]) {
			output.length = 0;
			await logs(...args);
			expect(output.join('\n')).not.toContain('private-value');
			expect(output.join('\n')).not.toContain(capability);
			expect(output.join('\n')).toMatch(/redacted|\[token\]/);
		}
		output.length = 0;
		await logs('--grep', 'private-value', '--json');
		expect(output).toEqual([]);
	});

	it.each([
		[['--limit', '0'], 'Limit'],
		[['--level', 'nope'], 'Level'],
		[['--grep', '['], 'regular expression'],
		[['--field', '=1'], 'dot.path=value'],
		[['--since', 'not-a-time'], 'ISO'],
		[['--since', 'mark'], 'No log mark'],
		[['--since', '2026-10-26', '--until', '2026-10-25'], '--since'],
		[['--list', 'nope'], '--list'],
		[['--list', 'fields', '--values', 'x'], 'either'],
		[['--follow', '--list', 'fields'], 'Discovery'],
		[['--show'], 'logs mark'],
		[['mark', '--json'], 'only --show']
	] as const)('rejects invalid options %j', async (args, message) => {
		await expect(logs(...args)).rejects.toThrow(message);
	});

	it('follows complete UTF-8 records once across appends, truncation, and rotation; cleans up on signal', async () => {
		vi.useFakeTimers();
		save({ event: 'initial', source: 'server' });
		const listeners = process.listenerCount('SIGTERM');
		const running = logs('--follow', '--source', 'server', '--json');
		await vi.advanceTimersByTimeAsync(0);
		expect(rows().map((row) => row.event)).toEqual(['initial']);
		const bytes = Buffer.from(JSON.stringify({ event: 'café', source: 'server' }) + '\n');
		const split = bytes.indexOf(Buffer.from('é')) + 1;
		appendFileSync(file, bytes.subarray(0, split));
		await vi.advanceTimersByTimeAsync(250);
		expect(output).toHaveLength(1);
		appendFileSync(file, bytes.subarray(split));
		appendFileSync(file, JSON.stringify({ event: 'ignored', source: 'client' }) + '\n');
		await vi.advanceTimersByTimeAsync(500);
		expect(rows().map((row) => row.event)).toEqual(['initial', 'café']);
		save({ event: 'truncated', source: 'server' });
		await vi.advanceTimersByTimeAsync(250);
		renameSync(file, `${file}.1`);
		save({ event: 'rotated', source: 'server' });
		await vi.advanceTimersByTimeAsync(250);
		process.emit('SIGTERM');
		await running;
		expect(rows().map((row) => row.event)).toEqual(['initial', 'café', 'truncated', 'rotated']);
		expect(process.listenerCount('SIGTERM')).toBe(listeners);
		expect(vi.getTimerCount()).toBe(0);
	});
});

describe('request trace command', () => {
	it('uses real evlog fields and explicitly reports missing span instrumentation without inferred timings', async () => {
		save(
			{
				requestId: 'r1',
				timestamp: '2026-10-25T10:00:01Z',
				method: 'GET',
				path: '/admin',
				status: 200,
				durationMs: 25.5,
				duration: '26ms',
				secret: 'never-print',
				message: 'private content'
			},
			{ request: { id: 'r1' }, capturedAt: '2026-10-25T10:00:00Z', source: 'runtime' },
			{ requestId: 'other', duration: 900 }
		);
		await runCommand(createTraceCommand(root), { rawArgs: ['r1', '--json'] });
		const report = rows()[0];
		expect(report.requestId).toBe('r1');
		expect(report.timeline).toHaveLength(2);
		expect(report.timeline[0]).not.toHaveProperty('durationMs');
		expect(report.timeline[1]).toMatchObject({ durationMs: 25.5, status: 200, path: '/admin' });
		expect(report).toMatchObject({ spans: [], spanInstrumentation: 'unavailable' });
		expect(report.note).toContain('not inferred start times');
		expect(output[0]).not.toMatch(/never-print|private content|startMs|unattributedMs/);
		await expect(runCommand(createTraceCommand(root), { rawArgs: ['missing'] })).rejects.toThrow(
			'No events found'
		);
	});

	it('renders validated nested local spans for only the selected request and discards invalid records', async () => {
		const parent = {
			id: 'parent',
			name: 'report.load',
			op: 'report',
			startMs: 2,
			durationMs: 30,
			status: 'ok'
		};
		const child = {
			id: 'child',
			parentId: 'parent',
			name: 'report.query',
			op: 'db',
			startMs: 5,
			durationMs: 10,
			status: 'error'
		};
		save(
			{
				requestId: 'other',
				localTrace: { durationMs: 99, spans: [{ ...parent, name: 'unrelated' }] }
			},
			{
				requestId: 'r1',
				localTrace: {
					durationMs: 40,
					spans: [
						{ ...child, sql: 'private query text' },
						parent,
						{ ...child, id: 'negative', durationMs: -1 },
						{ ...child, id: 'invalid-status', status: 'pending' },
						{ ...child, id: 'orphan', parentId: 'missing' },
						{ ...parent, id: 'cycle', parentId: 'cycle' },
						{ ...parent, id: 'duplicate' },
						{ ...parent, id: 'duplicate' },
						null
					]
				}
			}
		);
		await runCommand(createTraceCommand(root), { rawArgs: ['r1', '--json'] });
		const report = rows()[0];
		expect(report.spanInstrumentation).toBe('partial');
		expect(report.spans).toEqual([
			{ eventIndex: 0, ...parent },
			{ eventIndex: 0, ...child }
		]);
		expect(report.timeline[0].localTrace.durationMs).toBe(40);
		expect(report.invalidSpanCount).toBe(7);
		expect(report.note).toContain('not every database query');
		expect(output[0]).not.toMatch(/private query text|unrelated|unattributedMs|exclusiveMs/);
		output.length = 0;
		await runCommand(createTraceCommand(root), { rawArgs: ['r1'] });
		expect(output.join('\n')).toContain('+5ms 10ms error [child parent=parent] db report.query');
	});

	it('keeps rounded duration labels separate from precise numeric measurements', async () => {
		save({ requestId: 'r1', duration: '1.23s' });
		await runCommand(createTraceCommand(root), { rawArgs: ['r1', '--json'] });
		expect(rows()[0].timeline[0]).toMatchObject({ duration: '1.23s' });
		expect(rows()[0].timeline[0]).not.toHaveProperty('durationMs');
		output.length = 0;
		await logs();
		expect(output[0]).toContain('1.23s');
		save({ requestId: 'r1', duration: 12 });
		output.length = 0;
		await runCommand(createTraceCommand(root), { rawArgs: ['r1', '--json'] });
		expect(rows()[0].timeline[0].durationMs).toBe(12);
	});
});
