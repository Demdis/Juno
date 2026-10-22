import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	createTextTranslationService,
	developmentTextTranslationProvider
} from './text-translation';
import {
	createAzureTextTranslationProvider,
	resolveAzureTranslatorConfig,
	resolveTextTranslationProvider
} from './text-translation-azure';

const config = {
	key: 'secret',
	region: 'germanywestcentral',
	endpoint: 'https://translator.test'
};

const jsonResponse = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('Azure text translation provider', () => {
	it('detects the source language and translates into the other conversation languages', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(jsonResponse([{ language: 'en', score: 1 }]))
			.mockResolvedValueOnce(
				jsonResponse([
					{
						translations: [
							{ to: 'sk', text: 'Mestá potrebujú viac zelene.' },
							{ to: 'cs', text: 'Města potřebují víc zeleně.' }
						]
					}
				])
			);
		vi.stubGlobal('fetch', fetchMock);
		const service = createTextTranslationService(createAzureTextTranslationProvider(config));

		const result = await service.prepareText({
			text: 'Cities need more greenery.',
			fallbackLanguage: 'sk',
			targetLanguages: ['sk', 'cs', 'en']
		});

		expect(result).toEqual({
			originalLanguage: 'en',
			translations: [
				{ language: 'sk', text: 'Mestá potrebujú viac zelene.' },
				{ language: 'cs', text: 'Města potřebují víc zeleně.' }
			]
		});
		const [detectUrl, detectInit] = fetchMock.mock.calls[0];
		expect(detectUrl).toBe('https://translator.test/detect?api-version=3.0');
		expect(detectInit.headers).toMatchObject({
			'Ocp-Apim-Subscription-Key': 'secret',
			'Ocp-Apim-Subscription-Region': 'germanywestcentral'
		});
		expect(JSON.parse(detectInit.body)).toEqual([{ text: 'Cities need more greenery.' }]);
		expect(fetchMock.mock.calls[1][0]).toBe(
			'https://translator.test/translate?from=en&to=sk&to=cs&api-version=3.0'
		);
	});

	it('keeps the original text when Azure rejects the request', async () => {
		const errors: unknown[] = [];
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(jsonResponse({ error: { code: 401000 } }, 401))
		);
		const service = createTextTranslationService(createAzureTextTranslationProvider(config), {
			onError: (cause) => errors.push(cause)
		});

		const result = await service.prepareText({
			text: 'Text',
			fallbackLanguage: 'sk',
			targetLanguages: ['sk', 'cs']
		});

		expect(result).toEqual({ originalLanguage: 'sk', translations: [] });
		expect(String(errors[0])).toContain('Azure Translator detect failed (401)');
	});

	it('keeps the detected language when the translation response is incomplete', async () => {
		vi.stubGlobal(
			'fetch',
			vi
				.fn()
				.mockResolvedValueOnce(jsonResponse([{ language: 'cs' }]))
				.mockResolvedValueOnce(jsonResponse([{ translations: [{ to: 'sk', text: 'Text' }] }]))
		);
		const service = createTextTranslationService(createAzureTextTranslationProvider(config));

		const result = await service.prepareText({
			text: 'Text',
			fallbackLanguage: 'sk',
			targetLanguages: ['sk', 'en', 'cs']
		});

		expect(result).toEqual({ originalLanguage: 'cs', translations: [] });
	});
});

describe('resolveTextTranslationProvider', () => {
	it('requires both the Azure key and region', () => {
		expect(resolveAzureTranslatorConfig({ AZURE_TRANSLATOR_KEY: 'k' })).toBeUndefined();
		expect(
			resolveAzureTranslatorConfig({
				AZURE_TRANSLATOR_KEY: 'k',
				AZURE_TRANSLATOR_REGION: 'westeurope',
				AZURE_TRANSLATOR_ENDPOINT: 'https://custom.test/'
			})
		).toEqual({ key: 'k', region: 'westeurope', endpoint: 'https://custom.test' });
	});

	it('uses Azure when configured', () => {
		const provider = resolveTextTranslationProvider(
			{ AZURE_TRANSLATOR_KEY: 'k', AZURE_TRANSLATOR_REGION: 'westeurope' },
			{ dev: false }
		);
		expect(provider).toBeDefined();
		expect(provider).not.toBe(developmentTextTranslationProvider);
	});

	it('keeps the deterministic provider for development tools and local runs without a key', () => {
		expect(
			resolveTextTranslationProvider(
				{
					AZURE_TRANSLATOR_KEY: 'k',
					AZURE_TRANSLATOR_REGION: 'westeurope',
					DEV_ROUTES_ENABLED: 'true'
				},
				{ dev: true }
			)
		).toBe(developmentTextTranslationProvider);
		expect(resolveTextTranslationProvider({}, { dev: true })).toBe(
			developmentTextTranslationProvider
		);
	});

	it('disables machine translation in production without configuration', () => {
		expect(resolveTextTranslationProvider({}, { dev: false })).toBeUndefined();
	});
});
