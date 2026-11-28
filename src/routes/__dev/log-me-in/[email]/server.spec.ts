import { describe, expect, it, vi } from 'vitest';
import { GET } from './+server';

const navigation = {
	'sec-fetch-mode': 'navigate',
	'sec-fetch-dest': 'document',
	'sec-fetch-site': 'none'
};
const collaborator = 'amp-user=yes, workspace-member=yes, collaborator=yes';

async function open(
	headers: Record<string, string>,
	query = '',
	{ devRoutes = true, login = vi.fn(async () => ({})) } = {}
) {
	const url = new URL(`http://localhost:5173/__dev/log-me-in/admin%40juno.test${query}`);
	const event = {
		locals: { auth: { api: { developmentLogin: login } } },
		params: { email: 'admin@juno.test' },
		platform: { env: { DEV_ROUTES_ENABLED: devRoutes ? 'true' : 'false' } },
		request: new Request(url, { headers }),
		setHeaders: vi.fn(),
		url
	} as unknown as Parameters<typeof GET>[0];
	try {
		await GET(event);
		throw new Error('Expected a redirect or HTTP error.');
	} catch (result) {
		return { result: result as { status: number; location?: string }, login };
	}
}

describe('/__dev/log-me-in/[email]', () => {
	it('signs in on a typed navigation and redirects only to local paths', async () => {
		const { result, login } = await open(navigation, '?returnTo=%2Fo%2Fdemo%3Ftab%3Da');
		expect(result).toMatchObject({ status: 303, location: '/o/demo?tab=a' });
		expect(login).toHaveBeenCalledWith({ body: { email: 'admin@juno.test' } });
		for (const unsafe of ['%2F%2Fevil.example', 'https%3A%2F%2Fevil.example', '%2F%5Cevil'])
			expect((await open(navigation, `?returnTo=${unsafe}`)).result.location).toBe('/account');
	});

	it.each([
		['a cross-site navigation', { ...navigation, 'sec-fetch-site': 'cross-site' }],
		['a same-site navigation', { ...navigation, 'sec-fetch-site': 'same-site' }],
		['a fetch', { 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty', 'sec-fetch-site': 'none' }],
		[
			'an image',
			{ 'sec-fetch-mode': 'no-cors', 'sec-fetch-dest': 'image', 'sec-fetch-site': 'none' }
		],
		['a request without fetch metadata', {}],
		[
			'partial portal claims',
			{ ...navigation, 'sec-fetch-site': 'cross-site', 'x-amp-authenticated': 'amp-user=yes' }
		]
	])('rejects %s without creating a session', async (_name, headers) => {
		const { result, login } = await open(headers);
		expect(result.status).toBe(403);
		expect(login).not.toHaveBeenCalled();
	});

	it('accepts a cross-site navigation authenticated by the Amp portal', async () => {
		const headers = {
			...navigation,
			'sec-fetch-site': 'cross-site',
			'x-amp-authenticated': collaborator
		};
		expect((await open(headers)).result.status).toBe(303);
	});

	it('is hidden when development routes are disabled', async () => {
		const { result, login } = await open(navigation, '', { devRoutes: false });
		expect(result.status).toBe(404);
		expect(login).not.toHaveBeenCalled();
	});
});
