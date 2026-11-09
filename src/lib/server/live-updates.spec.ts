import { describe, expect, it, vi } from 'vitest';
import { LiveUpdateBus, liveFromInvalidations, liveUpdateTopic } from './live-updates';

const topicA = liveUpdateTopic('test', 'a');
const topicB = liveUpdateTopic('test', 'b');

describe('live update bus', () => {
	it('routes invalidations only to matching subscribers', async () => {
		const bus = new LiveUpdateBus();
		const subscription = bus.subscribe([topicA]);
		const next = subscription.next();

		bus.invalidate(topicB, topicA);

		await expect(next).resolves.toMatchObject({
			done: false,
			value: { revision: 1, topics: new Set([topicA]) }
		});
		await subscription.return(undefined);
		expect(bus.subscriberCount()).toBe(0);
	});

	it('fans out through one configurable bus', async () => {
		const bus = new LiveUpdateBus();
		const first = bus.subscribe([topicA]);
		const second = bus.subscribe([topicA, topicB]);
		const firstNext = first.next();
		const secondNext = second.next();

		bus.invalidate(topicA);

		await expect(firstNext).resolves.toMatchObject({ done: false });
		await expect(secondNext).resolves.toMatchObject({ done: false });
		await first.return(undefined);
		await second.return(undefined);
	});

	it('removes a subscription when its request aborts', async () => {
		const bus = new LiveUpdateBus();
		const abort = new AbortController();
		const subscription = bus.subscribe([topicA], { signal: abort.signal });
		const next = subscription.next();
		expect(bus.subscriberCount(topicA)).toBe(1);

		abort.abort();

		await expect(next).resolves.toEqual({ done: true, value: undefined });
		expect(bus.subscriberCount(topicA)).toBe(0);
	});

	it('does not lose an invalidation during the initial load', async () => {
		const bus = new LiveUpdateBus();
		let finishInitialLoad: (() => void) | undefined;
		let loads = 0;
		const stream = liveFromInvalidations({
			bus,
			topics: [topicA],
			load: async () => {
				loads += 1;
				if (loads === 1) await new Promise<void>((resolve) => (finishInitialLoad = resolve));
				return loads;
			}
		});
		const initial = stream.next();
		expect(bus.subscriberCount(topicA)).toBe(1);

		bus.invalidate(topicA);
		finishInitialLoad?.();

		await expect(initial).resolves.toEqual({ done: false, value: 1 });
		await expect(stream.next()).resolves.toEqual({ done: false, value: 2 });
		await stream.return(undefined);
		expect(bus.subscriberCount()).toBe(0);
	});

	it('throttles a busy topic to one immediate and one trailing invalidation per interval', async () => {
		vi.useFakeTimers();
		try {
			const bus = new LiveUpdateBus();
			let invalidations = 0;
			bus.onInvalidate(() => (invalidations += 1));
			for (let vote = 0; vote < 5; vote += 1) bus.invalidateThrottled(topicA, 2_000);
			expect(invalidations).toBe(1);
			await vi.advanceTimersByTimeAsync(1_999);
			expect(invalidations).toBe(1);
			await vi.advanceTimersByTimeAsync(1);
			expect(invalidations).toBe(2);
			await vi.advanceTimersByTimeAsync(4_000);
			expect(invalidations).toBe(2);
			bus.invalidateThrottled(topicA, 2_000);
			expect(invalidations).toBe(3);
			bus.dispose();
		} finally {
			vi.useRealTimers();
		}
	});

	it('uses collision-safe topic encoding', () => {
		expect(liveUpdateTopic('a', 'b:c')).not.toBe(liveUpdateTopic('a:b', 'c'));
	});
});
