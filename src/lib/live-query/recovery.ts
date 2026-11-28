export interface RecoverableLiveQuery {
	readonly done: boolean;
	readonly connected: boolean;
	readonly ready: boolean;
	readonly error: unknown;
	reconnect: () => Promise<void>;
}

export function retryableLiveError(error: unknown): boolean {
	if (error === undefined || error === null) return true; // Clean EOF.
	if (typeof error === 'object' && 'status' in error && typeof error.status === 'number') {
		return (
			error.status === 408 || error.status === 425 || error.status === 429 || error.status >= 500
		);
	}
	return error instanceof TypeError || (error instanceof Error && error.name === 'NetworkError');
}

/** Recover terminal transport interruptions without replacing query/current data or reloading a page. */
export function createLiveQueryRecovery(query: RecoverableLiveQuery) {
	let disposed = false;
	let reconnecting = false;
	let attempt = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function cancel() {
		clearTimeout(timer);
		timer = undefined;
	}

	function sync() {
		if (disposed) return;
		if (!query.done || !retryableLiveError(query.error)) {
			cancel();
			if (query.connected && query.ready && query.error === undefined) attempt = 0;
			return;
		}
		if (timer || reconnecting) return;
		const delay = Math.min(500 * 2 ** Math.min(attempt, 5), 15_000);
		timer = setTimeout(async () => {
			timer = undefined;
			if (disposed || !query.done || !retryableLiveError(query.error)) return;
			reconnecting = true;
			attempt += 1;
			try {
				await query.reconnect();
			} catch {
				// Query owns the error state. Never discard the last good data or retry a mutation.
			} finally {
				reconnecting = false;
				sync();
			}
		}, delay);
	}

	return {
		sync,
		dispose() {
			disposed = true;
			cancel();
		}
	};
}
