import { building, dev } from '$app/environment';
import type { ErrorEvent, EventHint } from '@sentry/sveltekit';

export const sentryDsn =
	'https://770dbb97a9e1a762528854e966a3ec0a@o4505675411488768.ingest.us.sentry.io/4511939191898112';

/** Deployed Workers currently target staging. Split this when production is added. */
export const sentryEnvironment = dev ? 'development' : 'staging';

export const sentryEnabled = !building && !dev && import.meta.env.MODE !== 'test';

const httpStatus = (error: unknown) => {
	if (!error || typeof error !== 'object' || !('status' in error)) return undefined;
	const status = Number(error.status);
	return Number.isFinite(status) ? status : undefined;
};

const errorMessage = (error: unknown) => {
	if (error instanceof Error) return error.message;
	if (typeof error === 'object' && error && 'message' in error) return String(error.message);
	return String(error ?? '');
};

export const shouldDropSentryEvent = (error: unknown, status?: number) => {
	const resolvedStatus = status ?? httpStatus(error);
	if (typeof resolvedStatus === 'number' && resolvedStatus >= 400 && resolvedStatus < 500) {
		return true;
	}

	const message = errorMessage(error);
	if (message.startsWith('Not found: ')) return true;

	if (
		dev &&
		(message.includes('Importing a module script failed') ||
			message.includes("evaluating 'module.default'"))
	) {
		return true;
	}

	return false;
};

export const sentryInitOptions = {
	dsn: sentryDsn,
	environment: sentryEnvironment,
	enabled: sentryEnabled,
	sendDefaultPii: false,
	tracesSampleRate: 1,
	beforeSend(event: ErrorEvent, hint: EventHint) {
		return shouldDropSentryEvent(hint.originalException) ? null : event;
	}
};
