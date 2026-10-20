import { runCommand, runMain } from 'citty';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('citty', async (importOriginal) => ({
	...(await importOriginal<typeof import('citty')>()),
	runMain: vi.fn()
}));

// Never read or mutate the developer's saved credentials or browser state.
vi.mock('node:fs', async (importOriginal) => ({
	...(await importOriginal<typeof import('node:fs')>()),
	existsSync: vi.fn((path: string) => path.endsWith('/auth.json')),
	readFileSync: vi.fn((path: string) => {
		if (!path.endsWith('/auth.json')) throw new Error('Unexpected file read.');
		return JSON.stringify({ cookies: [], createdAt: '2026-01-01T00:00:00.000Z' });
	}),
	mkdirSync: vi.fn(() => {
		throw new Error('Unexpected directory write.');
	}),
	writeFileSync: vi.fn(() => {
		throw new Error('Unexpected file write.');
	}),
	renameSync: vi.fn(() => {
		throw new Error('Unexpected file rename.');
	}),
	rmSync: vi.fn(() => {
		throw new Error('Unexpected file removal.');
	})
}));

beforeAll(async () => {
	await import('./dev-cli');
});

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
	vi.stubEnv('JUNO_URL', 'http://localhost:9999');
	vi.stubGlobal('fetch', fetchMock);
	vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
	fetchMock.mockReset();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

async function authStatus() {
	const main = vi.mocked(runMain).mock.calls[0][0];
	return runCommand(main, { rawArgs: ['auth', 'status'] });
}

describe('development CLI session verification', () => {
	it('treats a null get-session payload as unauthenticated without dereferencing it', async () => {
		fetchMock.mockResolvedValue(Response.json(null));

		await expect(authStatus()).rejects.toThrow('Not authenticated.');
		expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
			'http://localhost:9999/api/auth/get-session',
			expect.objectContaining({ headers: { cookie: '' } })
		);
		expect(console.log).not.toHaveBeenCalled();
	});

	it('preserves the invalid-response error for incomplete session objects', async () => {
		fetchMock.mockResolvedValue(Response.json({}));

		await expect(authStatus()).rejects.toThrow(
			'Session verification returned an invalid response.'
		);
	});

	it('preserves HTTP error details', async () => {
		fetchMock.mockResolvedValue(
			Response.json({ message: 'Session service unavailable' }, { status: 503 })
		);

		await expect(authStatus()).rejects.toThrow('503 Session service unavailable');
	});

	it('preserves non-JSON HTTP error status text', async () => {
		fetchMock.mockResolvedValue(
			new Response('Unavailable', { status: 503, statusText: 'Service Unavailable' })
		);

		await expect(authStatus()).rejects.toThrow('503 Service Unavailable');
	});

	it('reports a valid session as before', async () => {
		fetchMock.mockResolvedValue(
			Response.json({
				user: { id: 'test-user', email: 'cli@example.test' },
				session: { expiresAt: '2026-10-20T12:00:00.000Z', userAgent: 'juno-development-login' }
			})
		);

		await authStatus();

		expect(console.log).toHaveBeenNthCalledWith(
			1,
			'Authenticated as cli@example.test (test-user).'
		);
		expect(console.log).toHaveBeenNthCalledWith(2, 'Session expires 2026-10-20T12:00:00.000Z.');
	});
});
