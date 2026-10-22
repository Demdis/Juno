import { browser, building, dev } from '$app/environment';
import { redactConversationReportLocatorPath } from '$lib/conversation-report';
import { redactOrganizationInvitationPath } from '$lib/organization-invitation';
import type { ErrorEvent, EventHint, NodeOptions } from '@sentry/sveltekit';

type TransactionEvent = Parameters<NonNullable<NodeOptions['beforeSendTransaction']>>[0];

export const sentryDsn =
	'https://770dbb97a9e1a762528854e966a3ec0a@o4505675411488768.ingest.us.sentry.io/4511939191898112';

/**
 * Browser fallback; the server overrides it with the runtime `SENTRY_ENVIRONMENT`. Images are
 * promoted unchanged from staging to production, so the browser derives it from the host.
 */
export const sentryEnvironment = dev
	? 'development'
	: browser && !location.hostname.startsWith('staging.')
		? 'production'
		: 'staging';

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

const redactSentryString = (value: string): string =>
	redactOrganizationInvitationPath(redactConversationReportLocatorPath(value));

const redactSentryValue = (value: unknown): unknown => {
	if (typeof value === 'string') return redactSentryString(value);
	if (!value || typeof value !== 'object') return value;

	const redacted: Record<string, unknown> | unknown[] = Array.isArray(value) ? [] : {};
	const seen = new WeakSet<object>([value]);
	const pending: Array<{
		source: Record<string, unknown> | unknown[];
		target: Record<string, unknown> | unknown[];
	}> = [{ source: value as Record<string, unknown> | unknown[], target: redacted }];

	for (let item = pending.pop(); item; item = pending.pop()) {
		for (const [key, child] of Object.entries(item.source)) {
			let redactedChild = child;

			if (typeof child === 'string') {
				redactedChild = redactSentryString(child);
			} else if (child && typeof child === 'object') {
				if (seen.has(child)) {
					redactedChild = '[Circular]';
				} else {
					seen.add(child);
					redactedChild = Array.isArray(child) ? [] : {};
					pending.push({
						source: child as Record<string, unknown> | unknown[],
						target: redactedChild as Record<string, unknown> | unknown[]
					});
				}
			}

			Object.defineProperty(item.target, key, {
				value: redactedChild,
				enumerable: true,
				configurable: true,
				writable: true
			});
		}
	}

	return redacted;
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
