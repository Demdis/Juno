import { initLog, log } from 'evlog/client';
import type { HandleClientError } from '@sveltejs/kit';

initLog({
	service: 'juno-browser',
	transport: { enabled: true, endpoint: '/api/_evlog/ingest', credentials: 'same-origin' }
});

export const handleError: HandleClientError = ({ error, status, message }) => {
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
