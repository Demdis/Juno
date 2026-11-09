import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveUpdateBus, liveUpdateTopic } from './live-updates';
import { SharedLiveUpdates, type LiveUpdateTransport } from './postgres-live-updates';

const topic = liveUpdateTopic('private', 'organization-id', 'conversation-id');

function fakeTransport(peers: Set<(message: string) => void>) {
	let receive: (message: string) => void = () => undefined;
	let connected = () => undefined;
	const transport: LiveUpdateTransport = {
		listen: vi.fn(async (onMessage, onConnect) => {
			receive = onMessage;
			connected = onConnect;
			peers.add(receive);
			connected();
		}),
		notify: vi.fn(async (message) => {
			for (const peer of peers) peer(message);
		}),
		close: vi.fn(async () => {
			peers.delete(receive);
		})
	};
	return {
		transport,
		reconnect: () => connected(),
		receive: (message: string) => receive(message)
	};
}

afterEach(() => vi.useRealTimers());

describe('shared PostgreSQL live updates', () => {
	it('refreshes another instance without transmitting topics or creating a broadcast loop', async () => {
		vi.useFakeTimers();
		const peers = new Set<(message: string) => void>();
		const a = fakeTransport(peers);
		const b = fakeTransport(peers);
		const busA = new LiveUpdateBus();
		const busB = new LiveUpdateBus();
		const sharedA = new SharedLiveUpdates(busA, a.transport);
		const sharedB = new SharedLiveUpdates(busB, b.transport);
		const subscription = busB.subscribe([topic]);
		const next = subscription.next();
		busA.invalidate(topic);
		await vi.advanceTimersByTimeAsync(25);
		await expect(next).resolves.toMatchObject({ done: false, value: { topics: new Set([topic]) } });
		expect(a.transport.notify).toHaveBeenCalledExactlyOnceWith('refresh');
		expect(b.transport.notify).not.toHaveBeenCalled();
		await subscription.return(undefined);
		await Promise.all([sharedA.dispose(), sharedB.dispose()]);
	});

	it('does not refresh the sending instance again when its own notification echoes back', async () => {
		vi.useFakeTimers();
		const peers = new Set<(message: string) => void>();
		const a = fakeTransport(peers);
		const b = fakeTransport(peers);
		const busA = new LiveUpdateBus();
		const busB = new LiveUpdateBus();
		const sharedA = new SharedLiveUpdates(busA, a.transport);
		const sharedB = new SharedLiveUpdates(busB, b.transport);
		const other = liveUpdateTopic('private', 'organization-id', 'other-conversation');
		const local = busA.subscribe([other]);
		const localNext = local.next();
		busA.invalidate(topic);
		await vi.advanceTimersByTimeAsync(25);
		expect(a.transport.notify).toHaveBeenCalledExactlyOnceWith('refresh');
		// A has an unrelated subscriber: a refresh of all topics would wake it, its own write must not.
		let woke = false;
		void localNext.then(() => (woke = true));
		await vi.advanceTimersByTimeAsync(0);
		expect(woke).toBe(false);
		// A genuine remote hint still refreshes A.
		const remote = busB.subscribe([topic]);
		void remote.next();
		busB.invalidate(topic);
		await vi.advanceTimersByTimeAsync(25);
		await expect(localNext).resolves.toMatchObject({ done: false });
		await Promise.all([local.return(undefined), remote.return(undefined)]);
		await Promise.all([sharedA.dispose(), sharedB.dispose()]);
	});

	it('resyncs subscribers on reconnect and periodically when notifications were missed', async () => {
		vi.useFakeTimers();
		const fake = fakeTransport(new Set());
		const bus = new LiveUpdateBus();
		const shared = new SharedLiveUpdates(bus, fake.transport);
		const subscription = bus.subscribe([topic]);
		const next = subscription.next();
		fake.reconnect();
		await expect(next).resolves.toMatchObject({ done: false });
		const periodic = subscription.next();
		await vi.advanceTimersByTimeAsync(30_000);
		await expect(periodic).resolves.toMatchObject({ done: false });
		await subscription.return(undefined);
		await shared.dispose();
	});

	it('proves LISTEN delivery for readiness, including silently broken listeners', async () => {
		vi.useFakeTimers();
		const peers = new Set<(message: string) => void>();
		const fake = fakeTransport(peers);
		const shared = new SharedLiveUpdates(new LiveUpdateBus(), fake.transport);
		await expect(shared.ready()).resolves.toBe(true);
		peers.clear();
		const check = shared.ready();
		await vi.advanceTimersByTimeAsync(1500);
		await expect(check).resolves.toBe(false);
		await shared.dispose();
		await expect(shared.ready()).resolves.toBe(false);
	});

	it('retries an initial connection failure and cleans up pending readiness probes', async () => {
		vi.useFakeTimers();
		const fake = fakeTransport(new Set());
		vi.mocked(fake.transport.listen).mockRejectedValueOnce(new Error('offline'));
		const shared = new SharedLiveUpdates(new LiveUpdateBus(), fake.transport);
		await expect(shared.ready()).resolves.toBe(false);
		await vi.advanceTimersByTimeAsync(2000);
		await expect(shared.ready()).resolves.toBe(true);
		vi.mocked(fake.transport.notify).mockImplementation(async () => undefined);
		const check = shared.ready();
		await shared.dispose();
		await expect(check).resolves.toBe(false);
		expect(fake.transport.close).toHaveBeenCalledOnce();
	});
});
