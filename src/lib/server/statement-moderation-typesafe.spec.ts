import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	createTypesafeModerationProvider,
	resolveStatementModerationProvider,
	resolveTypesafeModerationConfig,
	TYPESAFE_API_URL_DEFAULT,
	TYPESAFE_MODEL_DEFAULT
} from './statement-moderation-typesafe';

const config = { apiKey: 'test-key', apiUrl: 'https://api.typesafe.ai', model: 'jev-latest' };

const typesafeResponse = (overrides: Record<string, unknown> = {}) => ({
	model: 'jev-latest',
	answers: {
		moderation_verdict: {
			type: 'choice',
			choice: 'flagged',
			probabilities: { ok: 0.05, 'needs-review': 0.15, flagged: 0.8 },
			confidence: 0.78
		},
		category_vulgarity: { type: 'noul', noul: 0.91 },
		category_hate: { type: 'noul', noul: 0.12 },
		category_harassment: { type: 'noul', noul: 0.66 },
		category_off_topic: { type: 'noul', noul: 0.2 },
		...overrides
	},
	usage: { input_tokens: 312, output_tokens: 48 }
});

const stubFetch = (response: unknown, status = 200) =>
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => new Response(JSON.stringify(response), { status }))
	);

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('resolveTypesafeModerationConfig', () => {
	it('returns undefined without a key', () => {
		expect(resolveTypesafeModerationConfig({})).toBeUndefined();
		expect(resolveTypesafeModerationConfig({ TYPESAFE_API_KEY: '  ' })).toBeUndefined();
	});

	it('applies defaults for url and model', () => {
		expect(resolveTypesafeModerationConfig({ TYPESAFE_API_KEY: 'k' })).toEqual({
			apiKey: 'k',
			apiUrl: TYPESAFE_API_URL_DEFAULT,
			model: TYPESAFE_MODEL_DEFAULT
		});
	});
});

describe('resolveStatementModerationProvider', () => {
	it('prefers the real provider when a key is set, even in dev', () => {
		const provider = resolveStatementModerationProvider({ TYPESAFE_API_KEY: 'k' }, { dev: true });
		expect(provider).toBeDefined();
	});

	it('falls back to the mock in dev and to undefined in prod', async () => {
		const mock = resolveStatementModerationProvider({}, { dev: true });
		expect(await mock?.assessStatement({ text: 'Hi', language: 'en' })).toMatchObject({
			model: 'mock'
		});
		expect(resolveStatementModerationProvider({}, { dev: false })).toBeUndefined();
	});
});

describe('createTypesafeModerationProvider', () => {
	it('maps verdict, categories, confidence, and model', async () => {
		stubFetch(typesafeResponse());
		const provider = createTypesafeModerationProvider(config);
		await expect(
			provider.assessStatement({ text: 'Some statement', language: 'en' })
		).resolves.toEqual({
			verdict: 'flagged',
			reasons: ['vulgarity', 'harassment'],
			confidence: 0.78,
			model: 'jev-latest'
		});
	});

	it('sends state, model, and questions to the systemone endpoint', async () => {
		const fetchMock = vi.fn(async () => new Response(JSON.stringify(typesafeResponse())));
		vi.stubGlobal('fetch', fetchMock);
		const provider = createTypesafeModerationProvider(config);
		await provider.assessStatement({
			text: 'Some statement',
			language: 'sk',
			conversationTitle: 'Media strategy'
		});
		const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
		expect(url).toBe('https://api.typesafe.ai/v1/systemone');
		expect(init.headers).toMatchObject({ authorization: 'Bearer test-key' });
		const body = JSON.parse(init.body as string) as {
			state: Record<string, string>;
			model: string;
			questions: Record<string, unknown>;
		};
		expect(body.model).toBe('jev-latest');
		expect(body.state).toMatchObject({
			statement: 'Some statement',
			language: 'sk',
			discussion_title: 'Media strategy'
		});
		expect(body.questions['moderation_verdict']).toBeDefined();
		expect(body.questions['category_vulgarity']).toBeDefined();
		expect(body.questions['category_off-topic']).toMatchObject({
			instructions: expect.stringContaining('clearly unrelated'),
			criteria: {
				true: expect.stringContaining('Clearly concerns a different subject'),
				false: expect.stringContaining('When uncertain, answer false')
			}
		});
	});

	it('passes through an ok verdict (the service layer clears its reasons)', async () => {
		stubFetch(
			typesafeResponse({
				moderation_verdict: {
					type: 'choice',
					choice: 'ok',
					probabilities: { ok: 0.9, 'needs-review': 0.07, flagged: 0.03 },
					confidence: 0.88
				}
			})
		);
		const provider = createTypesafeModerationProvider(config);
		// The service layer (not the provider) clears ok reasons; the provider keeps raw output.
		await expect(
			provider.assessStatement({ text: 'Fine statement', language: 'en' })
		).resolves.toMatchObject({ verdict: 'ok' });
	});

	it('makes a single attempt per statement, even on rate limits', async () => {
		const fetchMock = vi.fn(async () => new Response('busy', { status: 429 }));
		vi.stubGlobal('fetch', fetchMock);
		const provider = createTypesafeModerationProvider(config);
		await expect(
			provider.assessStatement({ text: 'Some statement', language: 'en' })
		).rejects.toThrow(/429/);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('does not retry auth errors', async () => {
		const fetchMock = vi.fn(async () => new Response('nope', { status: 401 }));
		vi.stubGlobal('fetch', fetchMock);
		const provider = createTypesafeModerationProvider(config);
		await expect(
			provider.assessStatement({ text: 'Some statement', language: 'en' })
		).rejects.toThrow(/401/);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('rejects an unknown verdict choice', async () => {
		stubFetch(
			typesafeResponse({
				moderation_verdict: {
					type: 'choice',
					choice: 'bad',
					probabilities: { bad: 1 },
					confidence: 1
				}
			})
		);
		const provider = createTypesafeModerationProvider(config);
		await expect(
			provider.assessStatement({ text: 'Some statement', language: 'en' })
		).rejects.toThrow(/invalid moderation verdict/);
	});
});
