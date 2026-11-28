import { describe, expect, it } from 'vitest';
import {
	createTextTranslationService,
	developmentTextTranslationProvider,
	type TextTranslationProvider
} from './text-translation';

describe('text translation service', () => {
	it('keeps the fallback language and does no work when translation is disabled', async () => {
		const result = await createTextTranslationService().prepareText({
			text: 'Original text',
			fallbackLanguage: 'en-gb',
			targetLanguages: ['cs', 'sk']
		});

		expect(result).toEqual({
			originalLanguage: 'en-GB',
			translations: []
		});
	});

	it('uses the development provider while preserving the provider-neutral result', async () => {
		const result = await createTextTranslationService(
			developmentTextTranslationProvider
		).prepareText({
			text: 'Rovnaký text',
			fallbackLanguage: 'sk',
			targetLanguages: ['sk', 'cs', 'en', 'CS']
		});

		expect(result).toEqual({
			originalLanguage: 'sk',
			translations: [
				{ language: 'cs', text: 'Rovnaký text' },
				{ language: 'en', text: 'Rovnaký text' }
			]
		});
	});

	it('uses detected language and excludes it from translation targets', async () => {
		const provider: TextTranslationProvider = {
			async detectLanguage() {
				return 'sk-SK';
			},
			async translateText({ text, targetLanguages }) {
				return targetLanguages.map((language) => ({ language, text: `${language}:${text}` }));
			}
		};
		const result = await createTextTranslationService(provider).prepareText({
			text: 'Ahoj',
			fallbackLanguage: 'en',
			targetLanguages: ['en', 'sk-SK', 'cs']
		});

		expect(result.originalLanguage).toBe('sk-SK');
		expect(result.translations).toEqual([
			{ language: 'en', text: 'en:Ahoj' },
			{ language: 'cs', text: 'cs:Ahoj' }
		]);
	});

	it('rejects incomplete provider output', async () => {
		const provider: TextTranslationProvider = {
			async detectLanguage({ fallbackLanguage }) {
				return fallbackLanguage;
			},
			async translateText() {
				return [{ language: 'cs', text: 'Text' }];
			}
		};

		await expect(
			createTextTranslationService(provider).translateText({
				text: 'Text',
				sourceLanguage: 'en',
				targetLanguages: ['cs', 'sk']
			})
		).rejects.toThrow('every requested language');
	});
});
