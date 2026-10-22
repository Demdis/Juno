import { MockLanguageModelV4 } from 'ai/test';
import { describe, expect, it } from 'vitest';
import {
	createTextTranslationService,
	developmentTextTranslationProvider
} from './text-translation';
import {
	createGeminiTextTranslationProvider,
	resolveTextTranslationProvider
} from './text-translation-gemini';

const jsonModel = (...responses: unknown[]) => {
	const queue = [...responses];
	return new MockLanguageModelV4({
		doGenerate: async () => ({
			content: [{ type: 'text', text: JSON.stringify(queue.shift()) }],
			finishReason: { unified: 'stop', raw: undefined },
			usage: {
				inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
				outputTokens: { total: 1, text: 1, reasoning: 0 }
			},
			warnings: []
		})
	});
};

const promptText = (model: MockLanguageModelV4, call: number) =>
	JSON.stringify(model.doGenerateCalls[call]?.prompt);

describe('Gemini text translation provider', () => {
	it('detects the source language and returns translations for the other conversation languages', async () => {
		const model = jsonModel(
			{ language: 'en' },
			{
				translations: [
					{ language: 'sk', text: 'Mestá potrebujú viac zelene.' },
					{ language: 'cs', text: 'Města potřebují víc zeleně.' }
				]
			}
		);
		const service = createTextTranslationService(createGeminiTextTranslationProvider(model));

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
		expect(promptText(model, 1)).toContain('Cities need more greenery.');
		expect(promptText(model, 1)).toContain('Slovak (sk), Czech (cs)');
	});

	it('keeps the original text when the provider fails, without failing the submission', async () => {
		const errors: unknown[] = [];
		const model = new MockLanguageModelV4({
			doGenerate: async () => {
				throw new Error('quota exceeded');
			}
		});
		const service = createTextTranslationService(createGeminiTextTranslationProvider(model), {
			onError: (cause) => errors.push(cause)
		});

		const result = await service.prepareText({
			text: 'Text',
			fallbackLanguage: 'sk',
			targetLanguages: ['sk', 'cs']
		});

		expect(result).toEqual({ originalLanguage: 'sk', translations: [] });
		expect(errors).toHaveLength(1);
	});

	it('keeps the detected language when only the translation response is incomplete', async () => {
		const model = jsonModel(
			{ language: 'cs' },
			{ translations: [{ language: 'sk', text: 'Text' }] }
		);
		const service = createTextTranslationService(createGeminiTextTranslationProvider(model));

		const result = await service.prepareText({
			text: 'Text',
			fallbackLanguage: 'sk',
			targetLanguages: ['sk', 'en', 'cs']
		});

		expect(result).toEqual({ originalLanguage: 'cs', translations: [] });
	});
});

describe('resolveTextTranslationProvider', () => {
	it('uses Gemini when an API key is configured', () => {
		const provider = resolveTextTranslationProvider(
			{ GOOGLE_GENERATIVE_AI_API_KEY: 'key' },
			{ dev: false }
		);
		expect(provider).toBeDefined();
		expect(provider).not.toBe(developmentTextTranslationProvider);
	});

	it('keeps the deterministic provider for development tools and local runs without a key', () => {
		expect(
			resolveTextTranslationProvider(
				{ GOOGLE_GENERATIVE_AI_API_KEY: 'key', DEV_ROUTES_ENABLED: 'true' },
				{ dev: true }
			)
		).toBe(developmentTextTranslationProvider);
		expect(resolveTextTranslationProvider({}, { dev: true })).toBe(
			developmentTextTranslationProvider
		);
	});

	it('disables machine translation in production without a key', () => {
		expect(
			resolveTextTranslationProvider({ GOOGLE_GENERATIVE_AI_API_KEY: ' ' }, { dev: false })
		).toBeUndefined();
	});
});
