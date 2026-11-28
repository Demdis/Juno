import { LiveUpdateBus } from './live-updates';
import { VoteSequencer } from './vote-sequencer';

export interface ApplicationServices {
	liveUpdates: LiveUpdateBus;
	voteSequencer: VoteSequencer;
	sharedLiveUpdates?: {
		ready: () => Promise<boolean>;
		dispose: () => Promise<void>;
	};
}

let services: ApplicationServices | undefined;

if (import.meta.hot) {
	import.meta.hot.dispose(() => {
		void services?.sharedLiveUpdates?.dispose();
		services?.liveUpdates.dispose();
		services = undefined;
	});
}

export function initializeApplicationServices(): ApplicationServices {
	services ??= { liveUpdates: new LiveUpdateBus(), voteSequencer: new VoteSequencer() };
	return services;
}

export function getApplicationServices(): ApplicationServices {
	return initializeApplicationServices();
}

/** Only the long-lived Node adapter enables PostgreSQL LISTEN/NOTIFY. */
export async function initializeSharedLiveUpdates(databaseUrl: string): Promise<void> {
	const current = initializeApplicationServices();
	if (current.sharedLiveUpdates) return;
	const { SharedLiveUpdates, createPostgresLiveTransport } =
		await import('./postgres-live-updates');
	current.sharedLiveUpdates = new SharedLiveUpdates(
		current.liveUpdates,
		createPostgresLiveTransport(databaseUrl)
	);
	process.once('sveltekit:shutdown', () => {
		void current.sharedLiveUpdates?.dispose();
	});
}

const voteSweepIntervalMs = 10_000;

/** Long-lived Node processes number votes left unsequenced by a crash, redeploy or failed run. */
export async function initializeVoteSequencingSweep(databaseUrl: string): Promise<void> {
	const { voteSequencer } = initializeApplicationServices();
	const { createOrganizationDb } = await import('./db/organization/client');
	const database = createOrganizationDb(databaseUrl);
	const sweep = () => voteSequencer.sweep(database);
	void sweep();
	const interval = setInterval(sweep, voteSweepIntervalMs);
	interval.unref?.();
	process.once('sveltekit:shutdown', () => clearInterval(interval));
}
