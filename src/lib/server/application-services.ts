import { LiveUpdateBus } from './live-updates';

export interface ApplicationServices {
	liveUpdates: LiveUpdateBus;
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
	services ??= { liveUpdates: new LiveUpdateBus() };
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
