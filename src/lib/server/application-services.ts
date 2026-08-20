import { LiveUpdateBus } from './live-updates';

export interface ApplicationServices {
	liveUpdates: LiveUpdateBus;
}

let services: ApplicationServices | undefined;

if (import.meta.hot) {
	import.meta.hot.dispose(() => {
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
