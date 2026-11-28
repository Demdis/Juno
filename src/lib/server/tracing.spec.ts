import { afterEach, expect, it, vi } from 'vitest';
import { traced, withDevelopmentTrace } from './tracing';

afterEach(() => vi.unstubAllEnvs());

it('keeps concurrent request timings separate and preserves nested failures', async () => {
	vi.stubEnv('DEV', true);
	const reports: Record<string, unknown>[] = [];
	const log = { set: (report: Record<string, unknown>) => reports.push(report) };
	const failure = new Error('synthetic failure');
	const results = await Promise.allSettled([
		withDevelopmentTrace(log, () =>
			traced('request-a', 'test', async () => {
				await new Promise((resolve) => setTimeout(resolve, 15));
				return traced('child-a', 'test', async () => {
					throw failure;
				});
			})
		),
		withDevelopmentTrace(log, () => traced('request-b', 'test', async () => 42))
	]);
	expect(results).toEqual([
		{ status: 'rejected', reason: failure },
		{ status: 'fulfilled', value: 42 }
	]);
	const traces = reports.map((report) => report.localTrace) as {
		durationMs: number;
		spans: { id: string; parentId?: string; name: string; status: string; durationMs: number }[];
	}[];
	const a = traces.find((trace) => trace.spans[0]?.name === 'request-a')!;
	const b = traces.find((trace) => trace.spans[0]?.name === 'request-b')!;
	expect(traces).toHaveLength(2);
	expect(a.spans.map((span) => span.name)).toEqual(['request-a', 'child-a']);
	expect(a.spans.map((span) => span.status)).toEqual(['error', 'error']);
	expect(a.spans[1].parentId).toBe(a.spans[0].id);
	expect(a.spans[0].parentId).toBeUndefined();
	expect(a.durationMs).toBeGreaterThanOrEqual(a.spans[0].durationMs);
	expect(b.spans.map((span) => span.name)).toEqual(['request-b']);
	expect(b.spans[0].status).toBe('ok');
	expect(b.spans[0].parentId).toBeUndefined();
});

it('does not add development trace payloads outside development', async () => {
	vi.stubEnv('DEV', false);
	const reports: unknown[] = [];
	expect(
		await withDevelopmentTrace({ set: (report) => reports.push(report) }, () =>
			traced('production', 'test', async () => 7)
		)
	).toBe(7);
	expect(reports).toEqual([]);
});
