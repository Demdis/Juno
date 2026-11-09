import postgres from 'postgres';
import type { LiveUpdateBus } from './live-updates';

const channel = 'juno_live_refresh_v1';
const probeTimeoutMs = 1500;

export interface LiveUpdateTransport {
	listen: (receive: (message: string) => void, connected: () => void) => Promise<void>;
	notify: (message: string) => Promise<void>;
	close: () => Promise<void>;
}

export function createPostgresLiveTransport(url: string): LiveUpdateTransport {
	// LISTEN requires a direct/session connection, never a transaction pool or Hyperdrive.
	const sql = postgres(url, {
		max: 1,
		prepare: false,
		fetch_types: false,
		connect_timeout: 3,
		connection: { application_name: 'juno-live-updates', statement_timeout: 1500 }
	});
	return {
		async listen(receive, connected) {
			await sql.listen(channel, receive, connected);
		},
		async notify(message) {
			await sql.notify(channel, message);
		},
		async close() {
			await sql.end({ timeout: 1 });
		}
	};
}

/** PostgreSQL carries refresh hints, never identifiers, topics, content or authorization. */
export class SharedLiveUpdates {
	#bus: LiveUpdateBus;
	#transport: LiveUpdateTransport;
	#disposed = false;
	#listening = false;
	#retry: ReturnType<typeof setTimeout> | undefined;
	#broadcast: ReturnType<typeof setTimeout> | undefined;
	#publishing = false;
	/** PostgreSQL delivers NOTIFY to the sending session too; skip that many `refresh` echoes. */
	#ownRefreshes = 0;
	#resync: ReturnType<typeof setInterval>;
	#unsubscribe: () => void;
	#probes = new Map<string, (ready: boolean) => void>();

	constructor(bus: LiveUpdateBus, transport: LiveUpdateTransport) {
		this.#bus = bus;
		this.#transport = transport;
		this.#unsubscribe = bus.onInvalidate(() => {
			if (this.#disposed || this.#broadcast || this.#publishing) return;
			this.#broadcast = setTimeout(() => {
				this.#broadcast = undefined;
				// Keep at most one publication queued during a database/network outage.
				this.#publishing = true;
				this.#ownRefreshes += 1;
				void this.#transport
					.notify('refresh')
					.catch(() => {
						this.#ownRefreshes = Math.max(0, this.#ownRefreshes - 1);
						// Periodic resync catches missed hints. Never fail an already committed write.
					})
					.finally(() => {
						this.#publishing = false;
					});
			}, 25);
			this.#broadcast.unref?.();
		});
		// NOTIFY is not a durable queue. Bound staleness after missed hints or publishing failures.
		this.#resync = setInterval(() => bus.invalidateAll(), 30_000);
		this.#resync.unref?.();
		void this.#connect();
	}

	async #connect(): Promise<void> {
		try {
			await this.#transport.listen(
				(message) => {
					if (this.#disposed) return;
					if (message === 'refresh') {
						// Local subscribers already saw this instance's own write. Skipping an echo
						// can at worst swap it with a concurrent remote hint, which the echo then covers.
						if (this.#ownRefreshes > 0) this.#ownRefreshes -= 1;
						else this.#bus.invalidateAll();
					} else this.#probes.get(message)?.(true);
				},
				() => {
					if (this.#disposed) return;
					this.#listening = true;
					// Echoes sent while disconnected never arrive; the full resync below covers them.
					this.#ownRefreshes = 0;
					// postgres.js re-establishes LISTEN automatically after a disconnect.
					this.#bus.invalidateAll();
				}
			);
		} catch {
			this.#listening = false;
			if (this.#disposed) return;
			this.#retry = setTimeout(() => void this.#connect(), 2000);
			this.#retry.unref?.();
		}
	}

	/** Round-trip through NOTIFY and this instance's LISTEN, not just a cached connection flag. */
	async ready(): Promise<boolean> {
		if (this.#disposed || !this.#listening) return false;
		const probe = `probe:${crypto.randomUUID()}`;
		return new Promise<boolean>((resolve) => {
			const finish = (ready: boolean) => {
				clearTimeout(timer);
				this.#probes.delete(probe);
				resolve(ready);
			};
			const timer = setTimeout(() => finish(false), probeTimeoutMs);
			this.#probes.set(probe, finish);
			void this.#transport.notify(probe).catch(() => finish(false));
		});
	}

	async dispose(): Promise<void> {
		this.#disposed = true;
		this.#unsubscribe();
		clearTimeout(this.#retry);
		clearTimeout(this.#broadcast);
		clearInterval(this.#resync);
		for (const finish of this.#probes.values()) finish(false);
		await this.#transport.close();
	}
}
