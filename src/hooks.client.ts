import { sentryEnabled, sentryInitOptions } from '$lib/sentry';
import * as Sentry from '@sentry/sveltekit';
import { initLog, log } from 'evlog/client';
import type { HandleClientError } from '@sveltejs/kit';

initLog({
	service: 'juno-browser',
	transport: { enabled: true, endpoint: '/api/_evlog/ingest', credentials: 'same-origin' }
});

if (sentryEnabled) Sentry.init(sentryInitOptions);

const handleClientError: HandleClientError = ({ error, status, message }) => {
	const normalized = error instanceof Error ? error : new Error(String(error));

	log.error({
		action: 'client_error',
		status,
		message,
		error: {
			name: normalized.name,
			message: normalized.message,
			stack: normalized.stack
		}
	});

	return { message };
};

export const handleError = sentryEnabled
	? Sentry.handleErrorWithSentry(handleClientError)
	: handleClientError;
