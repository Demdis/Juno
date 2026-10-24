import { describe, expect, it, vi } from 'vitest';

vi.mock('$lib/sentry', () => ({ sentryEnabled: false, sentryInitOptions: {} }));
vi.mock('evlog/sveltekit', () => ({
	createEvlogHooks: () => ({
		handle: vi.fn(),
		handleError: () => ({ message: 'Internal Server Error' })
	})
}));

import { handleError } from './hooks.server';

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
