import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/sentry', () => ({ sentryEnabled: false, sentryInitOptions: {} }));
vi.mock('evlog/sveltekit', () => ({
	createEvlogHooks: () => ({
		handle: vi.fn(),
		handleError: () => ({ message: 'Internal Server Error' })
	})
}));

import { formOriginHandle, handleError } from './hooks.server';

type HandleInput = Parameters<typeof formOriginHandle>[0];

describe('form origin protection', () => {
	it('returns a JSON error that enhanced and remote forms can parse', async () => {
		for (const headers of <Record<string, string>[]>[
			{ 'content-type': 'application/x-sveltekit-formdata' },
			{ 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }
		]) {
			const url = new URL('https://juno.example/login');
			const init: RequestInit = {
				method: 'POST',
				headers: { ...headers, origin: 'http://juno.example' },
				body: 'x'
			};
			const resolve = vi.fn();
			const response = await formOriginHandle({
				event: { url, request: new Request(url, init) },
				resolve
			} as unknown as HandleInput);
			expect(resolve).not.toHaveBeenCalled();
			expect(response.status).toBe(403);
			expect(await response.json()).toEqual({
				type: 'error',
				status: 403,
				error: { message: 'Cross-site form submissions are forbidden' }
			});
		}
	});
});

type ErrorInput = Parameters<typeof handleError>[0];

function input(platform?: unknown): ErrorInput {
	return {
		error: new Error('Underlying runtime failure'),
		status: 500,
		message: 'Internal Server Error',
		event: { platform }
	} as ErrorInput;
}

describe('runtime error handling', () => {
	it('returns a safe error when Node platform bindings have not been created', async () => {
		expect(await handleError(input())).toEqual({ message: 'Internal Server Error' });
		expect(await handleError(input({}))).toEqual({ message: 'Internal Server Error' });
	});

	it('preserves the staging-only detailed error behavior', async () => {
		expect(await handleError(input({ env: { SENTRY_ENVIRONMENT: 'staging' } }))).toEqual({
			message: 'Underlying runtime failure'
		});
	});
});
