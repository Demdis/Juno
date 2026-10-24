import postgres from 'postgres';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { describe, expect, it } from 'vitest';
import { LiveUpdateBus, liveUpdateTopic } from './live-updates';
import { SharedLiveUpdates, createPostgresLiveTransport } from './postgres-live-updates';

// Explicit opt-in: use a disposable local PostgreSQL cluster, never a production database.
const url = process.env.JUNO_TEST_POSTGRES_URL;

async function waitUntilReady(shared: SharedLiveUpdates) {
	const deadline = Date.now() + 12_000;
	while (Date.now() < deadline) {
		if (await shared.ready()) return;
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	throw new Error('Shared live updates did not become ready.');
}

describe.skipIf(!url)('real PostgreSQL cross-instance live updates', () => {
	it('delivers a mutation from a separate Node process', async () => {
		const bus = new LiveUpdateBus();
		const shared = new SharedLiveUpdates(bus, createPostgresLiveTransport(url!));
		const abort = new AbortController();
		const subscription = bus.subscribe([liveUpdateTopic('integration', 'child-process')], {
			signal: abort.signal
		});
		const child = spawn(
			process.execPath,
			[
				'--import',
				'tsx',
				'--input-type=module',
				'--eval',
				`
			import { LiveUpdateBus, liveUpdateTopic } from './src/lib/server/live-updates.ts';
			import { SharedLiveUpdates, createPostgresLiveTransport } from './src/lib/server/postgres-live-updates.ts';
			const bus = new LiveUpdateBus();
			const shared = new SharedLiveUpdates(bus, createPostgresLiveTransport(process.env.JUNO_TEST_POSTGRES_URL));
			process.on('message', () => bus.invalidate(liveUpdateTopic('integration', 'child-process')));
			process.on('SIGTERM', async () => { await shared.dispose(); process.exit(0); });
			while (!(await shared.ready())) await new Promise(resolve => setTimeout(resolve, 100));
			process.send('ready');
		`
			],
			{ stdio: ['ignore', 'ignore', 'pipe', 'ipc'] }
		);
		try {
			const childReady = once(child, 'message');
			await waitUntilReady(shared);
			await childReady;
			const next = subscription.next();
			child.send('invalidate');
			await expect(next).resolves.toMatchObject({ done: false });
		} finally {
			abort.abort();
			await subscription.return(undefined);
			const exited = once(child, 'exit');
			child.kill('SIGTERM');
			await exited;
			await shared.dispose();
		}
	}, 20_000);

	it('delivers invalidations between instances and reconnects after listener termination', async () => {
		const sql = postgres(url!, { max: 1 });
		const firstBus = new LiveUpdateBus();
		const secondBus = new LiveUpdateBus();
		const first = new SharedLiveUpdates(firstBus, createPostgresLiveTransport(url!));
		const second = new SharedLiveUpdates(secondBus, createPostgresLiveTransport(url!));
		const abort = new AbortController();
		const subscription = secondBus.subscribe([liveUpdateTopic('integration', 'private-id')], {
			signal: abort.signal
		});
		try {
			await Promise.all([waitUntilReady(first), waitUntilReady(second)]);
			const next = subscription.next();
			firstBus.invalidate(liveUpdateTopic('integration', 'private-id'));
			await expect(next).resolves.toMatchObject({ done: false });
			const resync = subscription.next();
			// The explicitly provided disposable database user must be allowed to terminate its sessions.
			await sql`select pg_terminate_backend(pid) from pg_stat_activity
				where application_name = 'juno-live-updates' and datname = current_database()`;
			await Promise.all([waitUntilReady(first), waitUntilReady(second)]);
			await expect(resync).resolves.toMatchObject({ done: false });
			const afterReconnect = subscription.next();
			firstBus.invalidate(liveUpdateTopic('integration', 'private-id'));
			await expect(afterReconnect).resolves.toMatchObject({ done: false });
		} finally {
			abort.abort();
			await subscription.return(undefined);
			await Promise.all([first.dispose(), second.dispose(), sql.end({ timeout: 1 })]);
		}
	}, 20_000);
});
