import { describe, expect, it } from 'vitest';
import { buildEmbedLoaderMarkup } from '$lib/embed/administration';
import { EMBED_LOADER_SOURCE } from '$lib/embed/loader';
import { GET as legacyGET } from '../v1.js/+server';
import { GET } from './+server';

type EmbedRouteId =
	Parameters<typeof GET>[0]['route']['id'] | Parameters<typeof legacyGET>[0]['route']['id'];

function createRequest<RouteId extends EmbedRouteId>(routeId: RouteId) {
	const url = new URL(routeId, 'https://juno.example');
	return {
		params: {},
		route: { id: routeId },
		url,
		request: new Request(url),
		fetch,
		getClientAddress: () => '127.0.0.1',
		setHeaders: () => {},
		platform: undefined,
		isDataRequest: false,
		isSubRequest: false,
		isRemoteRequest: false,
		// Static asset handlers must not depend on request-scoped services.
		get locals(): never {
			throw new Error('Static embed loaders must not access locals');
		},
		get cookies(): never {
			throw new Error('Static embed loaders must not access cookies');
		},
		get tracing(): never {
			throw new Error('Static embed loaders must not access tracing');
		}
	};
}

const request = createRequest('/embed/v2.js') satisfies Parameters<typeof GET>[0];
const legacyRequest = createRequest('/embed/v1.js') satisfies Parameters<typeof legacyGET>[0];

describe('GET /embed/v2.js', () => {
	it('serves the fixed loader with immutable JavaScript and security headers', async () => {
		const response = await GET(request);
		expect(response.status).toBe(200);
		expect(await response.text()).toBe(EMBED_LOADER_SOURCE);
		expect(response.headers.get('content-type')).toBe('text/javascript; charset=utf-8');
		expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
		expect(response.headers.get('x-content-type-options')).toBe('nosniff');
	});

	it('generates a distinct cache key even when the browser has a fresh immutable v1 asset', async () => {
		const cachedLegacyUrl = 'https://juno.example/embed/v1.js';
		const cache = new Map([[cachedLegacyUrl, 'previously cached loader body']]);
		const markup = buildEmbedLoaderMarkup({
			baseUrl: 'https://juno.example',
			organizationSlug: 'demo',
			conversationSlug: 'public-life',
			locator: 'placement_locator_1234567890'
		});
		const assetUrl = markup.match(/src="([^"]+)"/)?.[1];
		expect(assetUrl).toBe('https://juno.example/embed/v2.js');
		expect(cache.has(assetUrl!)).toBe(false);
		const fetched = await GET(request);
		expect(await fetched.text()).toBe(EMBED_LOADER_SOURCE);
		expect(cache.get(cachedLegacyUrl)).toBe('previously cached loader body');
	});

	it('retains the legacy endpoint and v1 messaging and continuity namespaces', async () => {
		const legacy = await legacyGET(legacyRequest);
		expect(legacy.status).toBe(200);
		expect(await legacy.text()).toBe(EMBED_LOADER_SOURCE);
		expect(EMBED_LOADER_SOURCE).toContain("var PROTOCOL = 'juno-conversation-embed/v1'");
		expect(EMBED_LOADER_SOURCE).toContain('juno.embed.v1.resume:');
	});
});
