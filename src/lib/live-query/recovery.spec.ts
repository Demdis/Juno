import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLiveQueryRecovery, retryableLiveError } from './recovery';

function query(error: unknown = undefined) {
	return {
		done: true,
		connected: false,
		ready: error === undefined,
		error,
		current: { draft: 'keep me', votes: 3 },
		reconnect: vi.fn(async (): Promise<void> => undefined)
	};
}

afterEach(() => vi.useRealTimers());

describe('live query recovery', () => {
	it.each([
		undefined,
		new TypeError('network failed'),
		{ status: 503 },
		{ status: 502 },
		{ status: 429 }
	])('retries a clean EOF or transient initial failure: %s', async (error) => {
		vi.useFakeTimers();
		const live = query(error);
		live.reconnect.mockImplementation(async () => {
			live.done = false;
			live.connected = true;
		});
		const recovery = createLiveQueryRecovery(live);
		recovery.sync();
		recovery.sync();
		await vi.advanceTimersByTimeAsync(500);
		expect(live.reconnect).toHaveBeenCalledOnce();
		expect(live.current).toEqual({ draft: 'keep me', votes: 3 });
		recovery.dispose();
	});

	it.each([400, 401, 403, 404, 422])('keeps HTTP %i terminal', async (status) => {
		vi.useFakeTimers();
		const live = query({ status });
		const recovery = createLiveQueryRecovery(live);
		recovery.sync();
		await vi.advanceTimersByTimeAsync(60_000);
		expect(live.reconnect).not.toHaveBeenCalled();
		recovery.dispose();
	});

	it('does not retry application errors or interfere with built-in network reconnects', async () => {
		vi.useFakeTimers();
		const live = query(new Error('application failure'));
		const recovery = createLiveQueryRecovery(live);
		recovery.sync();
		live.done = false;
		live.error = new TypeError('network failure');
		recovery.sync();
		await vi.advanceTimersByTimeAsync(60_000);
		expect(live.reconnect).not.toHaveBeenCalled();
		recovery.dispose();
	});

	it('backs off repeated failures and cancels retries on disposal', async () => {
		vi.useFakeTimers();
		const live = query({ status: 503 });
		live.reconnect.mockRejectedValue(new TypeError('offline'));
		const recovery = createLiveQueryRecovery(live);
		recovery.sync();
		await vi.advanceTimersByTimeAsync(500);
		expect(live.reconnect).toHaveBeenCalledTimes(1);
		await vi.advanceTimersByTimeAsync(999);
		expect(live.reconnect).toHaveBeenCalledTimes(1);
		await vi.advanceTimersByTimeAsync(1);
		expect(live.reconnect).toHaveBeenCalledTimes(2);
		recovery.dispose();
		await vi.advanceTimersByTimeAsync(60_000);
		expect(live.reconnect).toHaveBeenCalledTimes(2);
	});

	it('does not schedule further work when disposed during an in-flight retry', async () => {
		vi.useFakeTimers();
		const live = query();
		let complete = () => {};
		live.reconnect.mockImplementation(
			() =>
				new Promise<void>((resolve) => {
					complete = resolve;
				})
		);
		const recovery = createLiveQueryRecovery(live);
		recovery.sync();
		await vi.advanceTimersByTimeAsync(500);
		recovery.dispose();
		complete();
		await vi.advanceTimersByTimeAsync(60_000);
		expect(live.reconnect).toHaveBeenCalledOnce();
	});

	it('recognizes network-shaped errors without treating authorization errors as recoverable', () => {
		expect(retryableLiveError(Object.assign(new Error('offline'), { name: 'NetworkError' }))).toBe(
			true
		);
		expect(retryableLiveError({ status: 403 })).toBe(false);
	});
});
