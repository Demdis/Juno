import { startSpan } from '@sentry/sveltekit';
import { AsyncLocalStorage } from 'node:async_hooks';

interface LocalSpan {
	id: string;
	parentId?: string;
	name: string;
	op: string;
	startMs: number;
	durationMs: number;
	status: 'ok' | 'error';
}

interface LocalTrace {
	start: number;
	spans: LocalSpan[];
	parentId?: string;
}

const localTraces = new AsyncLocalStorage<LocalTrace>();

/** Capture only timings and developer-owned operation names, never SQL or arguments. */
export async function withDevelopmentTrace<T>(
	log: { set: (context: Record<string, unknown>) => void },
	fn: () => Promise<T>
): Promise<T> {
	if (!import.meta.env.DEV) return fn();
	const trace: LocalTrace = { start: performance.now(), spans: [] };
	return localTraces.run(trace, async () => {
		try {
			return await fn();
		} finally {
			log.set({ localTrace: { durationMs: performance.now() - trace.start, spans: trace.spans } });
		}
	});
}

export const traced = <T>(name: string, op: string, fn: () => Promise<T>): Promise<T> => {
	const trace = import.meta.env.DEV ? localTraces.getStore() : undefined;
	if (!trace) return startSpan({ name, op }, fn);
	const span: LocalSpan = {
		id: String(trace.spans.length + 1),
		parentId: trace.parentId,
		name,
		op,
		startMs: performance.now() - trace.start,
		durationMs: 0,
		status: 'ok'
	};
	trace.spans.push(span);
	return localTraces.run({ ...trace, parentId: span.id }, async () => {
		try {
			return await startSpan({ name, op }, fn);
		} catch (error) {
			span.status = 'error';
			throw error;
		} finally {
			span.durationMs = performance.now() - trace.start - span.startMs;
		}
	});
};
