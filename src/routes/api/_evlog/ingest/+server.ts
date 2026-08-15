import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

const MAX_BODY_BYTES = 32_768;
const MAX_STRING_LENGTH = 2_000;
const MAX_EVENTS_PER_MINUTE = 120;
const SENSITIVE_KEY = /authorization|cookie|credential|password|secret|session|token/i;
const windows = new Map<string, { startedAt: number; count: number }>();

function sanitize(value: unknown, depth = 0): unknown {
	if (depth > 5) return '[truncated]';
	if (typeof value === 'string') return value.slice(0, MAX_STRING_LENGTH);
	if (typeof value === 'number' || typeof value === 'boolean' || value === null) return value;
	if (Array.isArray(value)) return value.slice(0, 20).map((item) => sanitize(item, depth + 1));
	if (!value || typeof value !== 'object') return String(value);

	return Object.fromEntries(
		Object.entries(value)
			.slice(0, 50)
			.map(([key, item]) => [
				key,
				SENSITIVE_KEY.test(key) ? '[redacted]' : sanitize(item, depth + 1)
			])
	);
}

function checkRateLimit(address: string) {
	const now = Date.now();
	const current = windows.get(address);
	if (!current || now - current.startedAt >= 60_000) {
		windows.set(address, { startedAt: now, count: 1 });
		return;
	}
	current.count += 1;
	if (current.count > MAX_EVENTS_PER_MINUTE) error(429, 'Client log rate limit exceeded.');
}

export const POST: RequestHandler = async ({ getClientAddress, locals, request, url }) => {
	if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
		error(415, 'Client logs must use application/json.');
	}
	const origin = request.headers.get('origin');
	if (origin && origin !== url.origin) error(403, 'Cross-origin client logs are not accepted.');

	checkRateLimit(getClientAddress());
	const raw = await request.text();
	if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
		error(413, 'Client log is too large.');
	}

	let event: unknown;
	try {
		event = JSON.parse(raw);
	} catch {
		error(400, 'Client log must be valid JSON.');
	}
	if (!event || typeof event !== 'object' || Array.isArray(event)) {
		error(400, 'Client log must be an object.');
	}

	locals.log.set({ source: 'client', client: sanitize(event) });
	return new Response(null, { status: 204 });
};
