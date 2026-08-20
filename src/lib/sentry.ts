import { building, dev } from '$app/environment';

export const sentryDsn =
	'https://770dbb97a9e1a762528854e966a3ec0a@o4505675411488768.ingest.us.sentry.io/4511939191898112';

/** Deployed Workers currently target staging. Split this when production is added. */
export const sentryEnvironment = dev ? 'development' : 'staging';

export const sentryEnabled = !building && import.meta.env.MODE !== 'test';

export const sentryInitOptions = {
	dsn: sentryDsn,
	environment: sentryEnvironment,
	enabled: sentryEnabled,
	sendDefaultPii: false,
	tracesSampleRate: 1
} as const;
