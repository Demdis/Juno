export type LiveUpdateTopic = string & { readonly __liveUpdateTopic: unique symbol };

export interface LiveInvalidation {
	revision: number;
	topics: ReadonlySet<LiveUpdateTopic>;
}

type Subscriber = {
	topics: ReadonlySet<LiveUpdateTopic>;
	pending: Set<LiveUpdateTopic>;
	wake: (() => void) | null;
	closed: boolean;
};

export function liveUpdateTopic(namespace: string, ...parts: readonly string[]): LiveUpdateTopic {
	return JSON.stringify([namespace, ...parts]) as LiveUpdateTopic;
}

export class LiveUpdateBus {
	#subscribers = new Set<Subscriber>();
	#revision = 0;
	#disposed = false;
	#invalidationListeners = new Set<() => void>();
	#throttled = new Map<
		LiveUpdateTopic,
		{ pending: boolean; timer: ReturnType<typeof setTimeout> }
	>();

	/** Observe local writes only; remote refreshes must never be broadcast again. */
	onInvalidate(listener: () => void): () => void {
		this.#invalidationListeners.add(listener);
		return () => this.#invalidationListeners.delete(listener);
	}

	invalidate(...topics: readonly LiveUpdateTopic[]): void {
		if (this.#disposed || topics.length === 0) return;
		this.#revision += 1;
		for (const subscriber of this.#subscribers) {
			for (const topic of topics) {
				if (subscriber.topics.has(topic)) subscriber.pending.add(topic);
			}
			if (subscriber.pending.size > 0) {
				subscriber.wake?.();
				subscriber.wake = null;
			}
		}
		for (const listener of this.#invalidationListeners) listener();
	}

	/**
	 * Invalidate now, then at most once per interval while more invalidations arrive. Use for
	 * high-frequency topics where every subscriber reloading on every write would scale with
	 * writes × subscribers.
	 */
	invalidateThrottled(topic: LiveUpdateTopic, intervalMs: number): void {
		if (this.#disposed) return;
		const window = this.#throttled.get(topic);
		if (window) {
			window.pending = true;
			return;
		}
		this.invalidate(topic);
		const timer = setTimeout(() => {
			const pending = this.#throttled.get(topic)?.pending;
			this.#throttled.delete(topic);
			if (pending) this.invalidateThrottled(topic, intervalMs);
		}, intervalMs);
		timer.unref?.();
		this.#throttled.set(topic, { pending: false, timer });
	}

	/** Reload only topics already authorized by each local subscription. */
	invalidateAll(): void {
		if (this.#disposed) return;
		this.#revision += 1;
		for (const subscriber of this.#subscribers) {
			for (const topic of subscriber.topics) subscriber.pending.add(topic);
			if (subscriber.pending.size > 0) {
				subscriber.wake?.();
				subscriber.wake = null;
			}
		}
	}

	async *subscribe(
		topics: readonly LiveUpdateTopic[],
		options?: { signal?: AbortSignal }
	): AsyncGenerator<LiveInvalidation> {
		if (this.#disposed) return;
		const subscriber: Subscriber = {
			topics: new Set(topics),
			pending: new Set(),
			wake: null,
			closed: false
		};
		const close = () => {
			if (subscriber.closed) return;
			subscriber.closed = true;
			subscriber.wake?.();
			subscriber.wake = null;
		};
		options?.signal?.addEventListener('abort', close, { once: true });
		this.#subscribers.add(subscriber);

		try {
			while (!subscriber.closed && !this.#disposed) {
				if (subscriber.pending.size === 0) {
					await new Promise<void>((resolve) => {
						subscriber.wake = resolve;
						if (subscriber.closed || this.#disposed) resolve();
					});
				}
				if (subscriber.closed || this.#disposed) return;
				const pending = subscriber.pending;
				subscriber.pending = new Set();
				yield { revision: this.#revision, topics: pending };
			}
		} finally {
			options?.signal?.removeEventListener('abort', close);
			this.#subscribers.delete(subscriber);
			close();
		}
	}

	dispose(): void {
		if (this.#disposed) return;
		this.#disposed = true;
		for (const { timer } of this.#throttled.values()) clearTimeout(timer);
		this.#throttled.clear();
		for (const subscriber of this.#subscribers) {
			subscriber.closed = true;
			subscriber.wake?.();
			subscriber.wake = null;
		}
		this.#subscribers.clear();
		this.#invalidationListeners.clear();
	}

	subscriberCount(topic?: LiveUpdateTopic): number {
		if (!topic) return this.#subscribers.size;
		return [...this.#subscribers].filter((subscriber) => subscriber.topics.has(topic)).length;
	}
}

export async function* liveFromInvalidations<T>(options: {
	bus: LiveUpdateBus;
	topics: readonly LiveUpdateTopic[];
	signal?: AbortSignal;
	load: (invalidation: LiveInvalidation | null) => Promise<T>;
}): AsyncGenerator<T> {
	const invalidations = options.bus.subscribe(options.topics, { signal: options.signal });
	let nextInvalidation = invalidations.next();
	try {
		yield await options.load(null);
		while (true) {
			const invalidation = await nextInvalidation;
			if (invalidation.done) return;
			yield await options.load(invalidation.value);
			nextInvalidation = invalidations.next();
		}
	} finally {
		await invalidations.return(undefined);
	}
}
