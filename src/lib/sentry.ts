import { building, dev } from '$app/environment';
import { redactConversationReportLocatorPath } from '$lib/conversation-report';
import type { ErrorEvent, EventHint, NodeOptions } from '@sentry/sveltekit';

type TransactionEvent = Parameters<NonNullable<NodeOptions['beforeSendTransaction']>>[0];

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

const redactSentryValue = (value: unknown): unknown => {
	if (typeof value === 'string') return redactConversationReportLocatorPath(value);
	if (Array.isArray(value)) return value.map(redactSentryValue);
	if (!value || typeof value !== 'object') return value;
	return Object.fromEntries(
		Object.entries(value).map(([key, child]) => [key, redactSentryValue(child)])
	);
};

/** Sentry events are serializable envelopes; redact the capability locator from every string field. */
export const redactSentryReportLocator = <Event extends ErrorEvent | TransactionEvent>(
	event: Event
): Event => redactSentryValue(event) as Event;

export const sentryInitOptions = {
	dsn: sentryDsn,
	environment: sentryEnvironment,
	enabled: sentryEnabled,
	sendDefaultPii: false,
	tracesSampleRate: 1,
	beforeSend(event: ErrorEvent, hint: EventHint) {
		return shouldDropSentryEvent(hint.originalException) ? null : redactSentryReportLocator(event);
	},
	beforeSendTransaction(event: TransactionEvent) {
		return redactSentryReportLocator(event);
	}
};
