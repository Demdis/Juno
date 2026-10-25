import {
	closeSync,
	existsSync,
	fstatSync,
	mkdirSync,
	openSync,
	readFileSync,
	readSync,
	writeFileSync
} from 'node:fs';
import { join } from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { isDeepStrictEqual } from 'node:util';
import { defineCommand } from 'citty';
import { redactAmbassadorInvitationPath } from '../src/lib/ambassador-invitation';
import { redactConversationReportLocatorPath } from '../src/lib/conversation-report';
import { redactOrganizationInvitationPath } from '../src/lib/organization-invitation';

type Entry = Record<string, unknown>;
const levels: Record<string, number> = {
	trace: 0,
	debug: 10,
	info: 20,
	warn: 30,
	error: 40,
	fatal: 50
};
const sensitive =
	/authorization|cookie|credential|password|secret|session|token|api[-_]?key|^(raw)?body$/i;

// Apply the ingest contract before filtering as well as rendering, so discovery and regex
// cannot expose credential values from older or runtime-produced records either.
function redact(value: unknown): unknown {
	if (typeof value === 'string') {
		return redactConversationReportLocatorPath(
			redactAmbassadorInvitationPath(redactOrganizationInvitationPath(value))
		);
	}
	if (Array.isArray(value)) return value.map(redact);
	if (!value || typeof value !== 'object') return value;
	return Object.fromEntries(
		Object.entries(value).map(([key, child]) => [
			key,
			sensitive.test(key) ? '[redacted]' : redact(child)
		])
	);
}

function field(entry: unknown, path: string): unknown {
	let value = entry;
	for (const key of path.split('.')) {
		if (!value || typeof value !== 'object' || !Object.hasOwn(value, key)) return undefined;
		value = (value as Entry)[key];
	}
	return value;
}

function text(entry: Entry, paths: string[]): string | undefined {
	for (const path of paths) {
		const value = field(entry, path);
		if (typeof value === 'string' && value) return value;
	}
}

const timestamp = (entry: Entry) => text(entry, ['timestamp', 'capturedAt']);
const level = (entry: Entry) => text(entry, ['client.level', 'level']) ?? 'info';
const source = (entry: Entry) => text(entry, ['source']) ?? 'server';
const service = (entry: Entry) => text(entry, ['client.service', 'service', 'environment.service']);
const request = (entry: Entry) => text(entry, ['requestId', 'request.id']);
const route = (entry: Entry) => text(entry, ['path', 'route', 'request.path', 'client.path']);
const event = (entry: Entry) =>
	text(entry, ['event', 'client.event', 'client.action', 'message', 'client.message']);

function durationMs(entry: Entry): number | undefined {
	// Current evlog emits precise durationMs plus a rounded string duration. Keep
	// compatibility with older numeric duration records without parsing rounded labels.
	const value = entry.durationMs ?? entry.duration;
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function durationLabel(entry: Entry): string | undefined {
	const milliseconds = durationMs(entry);
	if (milliseconds !== undefined) return `${milliseconds}ms`;
	return typeof entry.duration === 'string' && /^\d+(?:\.\d+)?(?:ms|s)$/.test(entry.duration)
		? entry.duration
		: undefined;
}

function parseLines(content: string): Entry[] {
	return content.split('\n').flatMap((line) => {
		try {
			const value: unknown = JSON.parse(line);
			return value && typeof value === 'object' && !Array.isArray(value)
				? [redact(value) as Entry]
				: [];
		} catch {
			return [];
		}
	});
}

function readLogs(rootDir: string): Entry[] {
	const file = join(rootDir, '.dev', 'logs.ndjson');
	if (!existsSync(file)) throw new Error('No captured logs yet. Start Juno with pnpm dev.');
	return parseLines(readFileSync(file, 'utf8'));
}

function boundary(value: string | undefined, markFile: string, now: number): number | undefined {
	if (!value) return undefined;
	if (value === 'mark') {
		if (!existsSync(markFile))
			throw new Error('No log mark exists. Run ./dev-cli logs mark first.');
		const mark = JSON.parse(readFileSync(markFile, 'utf8')) as { markedAt?: unknown };
		if (typeof mark.markedAt !== 'string' || !Number.isFinite(Date.parse(mark.markedAt))) {
			throw new Error('Invalid log marker. Run ./dev-cli logs mark again.');
		}
		return Date.parse(mark.markedAt);
	}
	const relative = /^(\d+)(ms|s|m|h|d)$/.exec(value);
	const units: Record<string, number> = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 };
	const parsed = relative ? now - Number(relative[1]) * units[relative[2]] : Date.parse(value);
	if (!Number.isFinite(parsed))
		throw new Error('Use an ISO timestamp, mark, or duration such as 15m.');
	return parsed;
}

function format(entry: Entry, expanded: boolean): string {
	if (expanded) return JSON.stringify(entry, null, 2);
	const time = timestamp(entry);
	const details = [
		text(entry, ['method', 'request.method']),
		route(entry),
		entry.status,
		durationLabel(entry),
		text(entry, ['message', 'client.message', 'client.action', 'event'])
	].filter((value) => value !== undefined);
	return `${time && Number.isFinite(Date.parse(time)) ? new Date(time).toLocaleTimeString('en-GB') : '--:--:--'} ${level(entry).toUpperCase().padEnd(5)} ${source(entry).padEnd(7)} [${service(entry) ?? 'juno'}] ${details.join(' ')}`;
}

// Citty 0.2 keeps only the last string option. Collect the repeatable filters from
// raw arguments, skipping other string option values (which can contain flag-like text).
function repeated(rawArgs: string[], name: 'field' | 'has'): string[] {
	const booleans = new Set(['--show', '--follow', '-f', '--expand', '--json']);
	const values: string[] = [];
	for (let index = 0; index < rawArgs.length; index++) {
		const token = rawArgs[index];
		if (token === '--') break;
		if (token.startsWith(`--${name}=`)) values.push(token.slice(name.length + 3));
		else if (token === `--${name}`) values.push(rawArgs[++index] ?? '');
		else if (
			token.startsWith('-') &&
			!token.includes('=') &&
			!booleans.has(token) &&
			!token.startsWith('--no-')
		)
			index++;
	}
	return values;
}

function discovery(
	entries: Entry[],
	list: string | undefined,
	values: string | undefined,
	json: boolean,
	limit: number
) {
	const counts = new Map<string, { count: number; value?: unknown; types: Set<string> }>();
	function add(key: string, value: unknown) {
		const row = counts.get(key) ?? { count: 0, value, types: new Set<string>() };
		row.count++;
		row.types.add(value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value);
		counts.set(key, row);
	}
	function walk(value: unknown, path = '') {
		if (path) add(path, value);
		if (value && typeof value === 'object') {
			for (const [key, child] of Object.entries(value)) walk(child, path ? `${path}.${key}` : key);
		}
	}
	const selectors: Record<string, (entry: Entry) => unknown> = {
		events: event,
		sources: source,
		levels: level,
		services: service
	};
	for (const entry of entries) {
		if (list === 'fields') walk(entry);
		else {
			const value = values ? field(entry, values) : selectors[list!](entry);
			if (value !== undefined) add(JSON.stringify(value), value);
		}
	}
	for (const [key, row] of [...counts]
		.sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
		.slice(0, limit)) {
		const result =
			list === 'fields'
				? { field: key, count: row.count, types: [...row.types].sort() }
				: { ...(values ? { field: values } : { type: list }), value: row.value, count: row.count };
		console.log(
			json
				? JSON.stringify(result)
				: `${row.count}\t${key}${list === 'fields' ? `\t${[...row.types].sort().join(',')}` : ''}`
		);
	}
}

export function createLogsCommand(rootDir: string) {
	return defineCommand({
		meta: {
			name: 'logs',
			description: 'Read, filter, discover, mark, or follow unified evlog events'
		},
		args: {
			action: { type: 'positional', required: false, description: 'mark: save a time boundary' },
			show: { type: 'boolean', description: 'Show the saved marker (logs mark --show)' },
			level: {
				type: 'string',
				description: 'Minimum severity: trace, debug, info, warn, error, fatal'
			},
			source: { type: 'string', description: 'Exact source: client, server, runtime' },
			service: { type: 'string', description: 'Exact service name' },
			request: { type: 'string', description: 'Exact request ID' },
			user: { type: 'string', description: 'Exact user ID' },
			organization: { type: 'string', description: 'Exact organization ID or slug' },
			route: { type: 'string', description: 'Route or request path substring' },
			event: { type: 'string', description: 'Exact event, client action, or message' },
			since: {
				type: 'string',
				description: 'Inclusive lower bound: ISO timestamp, duration, or mark'
			},
			until: {
				type: 'string',
				description: 'Inclusive upper bound: ISO timestamp, duration, or mark'
			},
			field: {
				type: 'string',
				description: 'Exact dot.path=value; JSON values supported (repeatable)'
			},
			has: {
				type: 'string',
				description: 'Require dot.path to exist, including null (repeatable)'
			},
			grep: { type: 'string', description: 'Case-insensitive regex over redacted event JSON' },
			list: { type: 'string', description: 'Count fields, events, sources, levels, or services' },
			values: { type: 'string', description: 'Count values of a nested dot.path' },
			limit: {
				type: 'string',
				default: '100',
				description: 'Maximum matching entries or discovery rows (1–10000)'
			},
			follow: { type: 'boolean', alias: 'f', description: 'Follow appended events until Ctrl-C' },
			expand: { type: 'boolean', description: 'Pretty-print complete redacted events' },
			json: { type: 'boolean', description: 'Emit NDJSON' }
		},
		async run({ args, rawArgs }) {
			const markFile = join(rootDir, '.dev', 'log-mark.json');
			if (args.action) {
				if (args.action !== 'mark') throw new Error('The only logs action is mark.');
				if (rawArgs.some((arg) => arg.startsWith('-') && arg !== '--show')) {
					throw new Error('logs mark supports only --show.');
				}
				if (args.show) {
					console.log(new Date(boundary('mark', markFile, Date.now())!).toISOString());
				} else {
					mkdirSync(join(rootDir, '.dev'), { recursive: true, mode: 0o700 });
					const markedAt = new Date().toISOString();
					writeFileSync(markFile, JSON.stringify({ markedAt }), { mode: 0o600 });
					console.log(`Log mark written at ${markedAt}`);
				}
				return;
			}
			if (args.show) throw new Error('Use logs mark --show.');
			const limit = Number(args.limit);
			if (!Number.isInteger(limit) || limit < 1 || limit > 10000)
				throw new Error('Limit must be between 1 and 10000.');
			const minimum = args.level?.toLowerCase();
			if (minimum && !Object.hasOwn(levels, minimum))
				throw new Error('Level must be trace, debug, info, warn, error, or fatal.');
			if (args.list && !['fields', 'events', 'sources', 'levels', 'services'].includes(args.list))
				throw new Error('Use --list fields, events, sources, levels, or services.');
			if (args.list && args.values) throw new Error('Use either --list or --values, not both.');
			if (args.follow && (args.list || args.values))
				throw new Error('Discovery cannot be combined with --follow.');
			const now = Date.now();
			const since = boundary(args.since, markFile, now);
			const until = boundary(args.until, markFile, now);
			if (since !== undefined && until !== undefined && since > until)
				throw new Error('--since must not be after --until.');
			let grep: RegExp | undefined;
			try {
				if (args.grep) grep = new RegExp(args.grep, 'i');
			} catch {
				throw new Error('Invalid --grep regular expression.');
			}
			const requiredFields = repeated(rawArgs, 'has');
			if (requiredFields.some((path) => !path.trim())) throw new Error('Use --has dot.path.');
			const fields = repeated(rawArgs, 'field').map((input) => {
				const index = input.indexOf('=');
				if (index <= 0 || !input.slice(0, index).trim())
					throw new Error('Use --field dot.path=value.');
				const raw = input.slice(index + 1);
				let expected: unknown = raw;
				try {
					expected = JSON.parse(raw);
				} catch {
					/* Unquoted strings are allowed. */
				}
				return { path: input.slice(0, index).trim(), expected };
			});
			const matches = (entry: Entry) => {
				const time = Date.parse(timestamp(entry) ?? '');
				return (
					(!minimum || (levels[level(entry).toLowerCase()] ?? 20) >= levels[minimum]) &&
					(!args.source || source(entry) === args.source) &&
					(!args.service || service(entry) === args.service) &&
					(!args.request || request(entry) === args.request) &&
					(!args.user || text(entry, ['user.id', 'client.userId']) === args.user) &&
					(!args.organization ||
						[text(entry, ['organization.id']), text(entry, ['organization.slug'])].includes(
							args.organization
						)) &&
					(!args.route || (route(entry) ?? '').includes(args.route)) &&
					(!args.event || event(entry) === args.event) &&
					(since === undefined || time >= since) &&
					(until === undefined || time <= until) &&
					(!grep || grep.test(JSON.stringify(entry))) &&
					fields.every(
						({ path, expected }) =>
							field(entry, path) !== undefined && isDeepStrictEqual(field(entry, path), expected)
					) &&
					requiredFields.every((path) => field(entry, path) !== undefined)
				);
			};
			const emit = (entry: Entry) =>
				console.log(args.json ? JSON.stringify(entry) : format(entry, Boolean(args.expand)));
			if (args.list || args.values) {
				discovery(
					readLogs(rootDir).filter(matches),
					args.list,
					args.values,
					Boolean(args.json),
					limit
				);
				return;
			}
			if (!args.follow) {
				readLogs(rootDir).filter(matches).slice(-limit).forEach(emit);
				return;
			}
			await follow(join(rootDir, '.dev', 'logs.ndjson'), matches, emit, limit);
		}
	});
}

// Read the initial snapshot and its offset through the same descriptor; an append between
// snapshot rendering and polling is not lost. Decode only complete lines, including split UTF-8.
async function follow(
	file: string,
	matches: (entry: Entry) => boolean,
	emit: (entry: Entry) => void,
	limit: number
) {
	let offset = 0;
	let inode: number | undefined;
	let pending = '';
	let decoder = new StringDecoder('utf8');
	function poll(initial = false) {
		let fd: number;
		try {
			fd = openSync(file, 'r');
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
			throw error;
		}
		try {
			const stat = fstatSync(fd);
			if (inode !== stat.ino || stat.size < offset) {
				offset = 0;
				pending = '';
				decoder = new StringDecoder('utf8');
			}
			inode = stat.ino;
			const buffer = Buffer.alloc(Math.max(0, stat.size - offset));
			let count = 0;
			while (count < buffer.length) {
				const size = readSync(fd, buffer, count, buffer.length - count, offset + count);
				if (!size) break;
				count += size;
			}
			offset += count;
			const lines = `${pending}${decoder.write(buffer.subarray(0, count))}`.split('\n');
			pending = lines.pop() ?? '';
			const entries = parseLines(lines.join('\n')).filter(matches);
			(initial ? entries.slice(-limit) : entries).forEach(emit);
		} finally {
			closeSync(fd);
		}
	}
	poll(true);
	await new Promise<void>((resolve, reject) => {
		const stop = () => {
			cleanup();
			resolve();
		};
		const timer = setInterval(() => {
			try {
				poll();
			} catch (error) {
				cleanup();
				reject(error);
			}
		}, 250);
		function cleanup() {
			clearInterval(timer);
			process.off('SIGINT', stop);
			process.off('SIGTERM', stop);
		}
		process.once('SIGINT', stop);
		process.once('SIGTERM', stop);
	});
}

interface LocalSpan {
	id: string;
	parentId?: string;
	name: string;
	op: string;
	startMs: number;
	durationMs: number;
	status: 'ok' | 'error';
}

function localTrace(entry: Entry) {
	const value = entry.localTrace;
	if (!value || typeof value !== 'object' || !Object.hasOwn(value, 'spans')) return undefined;
	const trace = value as Entry;
	const nonnegative = (value: unknown): value is number =>
		typeof value === 'number' && Number.isFinite(value) && value >= 0;
	if (!Array.isArray(trace.spans) || !nonnegative(trace.durationMs)) {
		return { available: false, durationMs: undefined, spans: [], invalidSpanCount: 1 };
	}
	const spans: LocalSpan[] = [];
	let invalidSpanCount = 0;
	for (const value of trace.spans) {
		if (!value || typeof value !== 'object' || Array.isArray(value)) {
			invalidSpanCount++;
			continue;
		}
		const span = value as Entry;
		if (
			!['id', 'name', 'op'].every((key) => typeof span[key] === 'string' && span[key].trim()) ||
			(span.parentId !== undefined &&
				(typeof span.parentId !== 'string' || !span.parentId.trim())) ||
			!nonnegative(span.startMs) ||
			!nonnegative(span.durationMs) ||
			(span.status !== 'ok' && span.status !== 'error')
		) {
			invalidSpanCount++;
			continue;
		}
		// Copy only the instrumentation contract, never arbitrary properties in a log record.
		spans.push({
			id: span.id as string,
			...(span.parentId === undefined ? {} : { parentId: span.parentId as string }),
			name: span.name as string,
			op: span.op as string,
			startMs: span.startMs,
			durationMs: span.durationMs,
			status: span.status
		});
	}
	// Reject duplicate IDs, dangling parents and cycles rather than presenting false nesting.
	const counts = new Map<string, number>();
	for (const span of spans) counts.set(span.id, (counts.get(span.id) ?? 0) + 1);
	const byId = new Map(
		spans.filter((span) => counts.get(span.id) === 1).map((span) => [span.id, span])
	);
	const valid = spans.filter((span) => {
		const seen = new Set<string>();
		let current: LocalSpan | undefined = span;
		while (current) {
			if (seen.has(current.id) || !byId.has(current.id)) return false;
			seen.add(current.id);
			if (current.parentId === undefined) return true;
			current = byId.get(current.parentId);
		}
		return false;
	});
	invalidSpanCount += spans.length - valid.length;
	return {
		available: true,
		durationMs: trace.durationMs,
		spans: valid.sort((a, b) => a.startMs - b.startMs),
		invalidSpanCount
	};
}

export function createTraceCommand(rootDir: string) {
	return defineCommand({
		meta: {
			name: 'trace',
			description: 'Inspect request-wide events and measured, partially instrumented local spans'
		},
		args: {
			request: { type: 'positional', required: true, description: 'Request ID from server logs' },
			json: { type: 'boolean', description: 'Print structured request timeline' }
		},
		run({ args }) {
			const entries = readLogs(rootDir).filter((entry) => request(entry) === args.request);
			if (!entries.length)
				throw new Error(
					'No events found for this request in the current local log. It may have rotated out.'
				);
			const timeline = entries
				.map((entry) => ({
					timestamp: timestamp(entry),
					source: source(entry),
					level: level(entry),
					service: service(entry),
					method: text(entry, ['method', 'request.method']),
					path: route(entry),
					route: text(entry, ['route']),
					status: typeof entry.status === 'number' ? entry.status : undefined,
					durationMs: durationMs(entry),
					duration: durationLabel(entry),
					localTrace: localTrace(entry)
				}))
				.sort(
					(a, b) => (Date.parse(a.timestamp ?? '') || 0) - (Date.parse(b.timestamp ?? '') || 0)
				);
			const available = timeline.some((entry) => entry.localTrace?.available);
			const spans = timeline.flatMap((entry, eventIndex) =>
				(entry.localTrace?.spans ?? []).map((span) => ({ eventIndex, ...span }))
			);
			const invalidSpanCount = timeline.reduce(
				(count, entry) => count + (entry.localTrace?.invalidSpanCount ?? 0),
				0
			);
			const note =
				'Timestamps are recorded event timestamps, not inferred start times. Event durationMs is evlog duration; localTrace.durationMs measures the local request scope. ' +
				(available
					? 'Partial instrumentation: spans measure only existing traced() scopes, not every database query. startMs is measured from the local request scope start; id/parentId describe nesting within eventIndex. Spans can overlap or nest: do not sum durations. Uninstrumented work is not assumed to be database time; no child-exclusive or uncovered timings are inferred.'
					: 'Local span instrumentation is unavailable: database/phase timings, parent-child spans, and uncovered time cannot be determined from this log.') +
				(invalidSpanCount
					? ` Ignored ${invalidSpanCount} invalid span records or trace envelopes.`
					: '');
			const report = {
				requestId: args.request,
				timeline,
				spans,
				spanInstrumentation: available ? 'partial' : 'unavailable',
				invalidSpanCount,
				note
			};
			if (args.json) console.log(JSON.stringify(report, null, 2));
			else {
				console.log(`Request: ${args.request}`);
				for (const entry of timeline)
					console.log(
						`${entry.timestamp ?? '(no timestamp)'} ${entry.source} ${entry.method ?? ''} ${entry.path ?? ''} → ${entry.status ?? '?'} (${entry.duration ?? 'duration unavailable'})`
					);
				for (const span of spans)
					console.log(
						`event ${span.eventIndex} +${span.startMs}ms ${span.durationMs}ms ${span.status} [${span.id}${span.parentId ? ` parent=${span.parentId}` : ''}] ${span.op} ${span.name}`
					);
				console.log(note);
			}
		}
	});
}
