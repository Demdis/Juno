import { describe, expect, it, vi } from 'vitest';
import { VoteSequencer } from './vote-sequencer';
import { LiveUpdateBus } from './live-updates';
import { applicationReady } from './readiness';

const env = {
	CONTROL_DATABASE_URL: 'postgres://control.test/control',
	ORGANIZATION_DATABASE_URL: 'postgres://organization.test/organization'
} as App.RuntimeEnv;
const services = () => ({ liveUpdates: new LiveUpdateBus(), voteSequencer: new VoteSequencer() });

describe('application readiness', () => {
	it('checks both application databases', async () => {
		const checkDatabase = vi.fn(async () => undefined);
		await expect(applicationReady(env, services(), checkDatabase)).resolves.toBe(true);
		expect(checkDatabase.mock.calls).toEqual([
			[env.CONTROL_DATABASE_URL],
			[env.ORGANIZATION_DATABASE_URL]
		]);
	});

	it('fails closed when a database or its configuration is unavailable', async () => {
		await expect(
			applicationReady(env, services(), async () => {
				throw new Error('private detail');
			})
		).resolves.toBe(false);
		await expect(applicationReady({} as App.RuntimeEnv, services(), vi.fn())).resolves.toBe(false);
	});

	it('requires a working shared listener when postgres mode is selected', async () => {
		const postgresEnv = { ...env, JUNO_LIVE_UPDATES: 'postgres' as const };
		const checkDatabase = vi.fn(async () => undefined);
		await expect(applicationReady(postgresEnv, services(), checkDatabase)).resolves.toBe(false);
		const shared = {
			...services(),
			sharedLiveUpdates: { ready: vi.fn(async () => false), dispose: vi.fn() }
		};
		await expect(applicationReady(postgresEnv, shared, checkDatabase)).resolves.toBe(false);
		shared.sharedLiveUpdates.ready.mockResolvedValue(true);
		await expect(applicationReady(postgresEnv, shared, checkDatabase)).resolves.toBe(true);
	});
});
