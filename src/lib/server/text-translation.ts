import { canonicalizeLanguage } from '$lib/language-preference';

export interface LanguageDetectionInput {
	text: string;
	fallbackLanguage: string;
}

export interface TextTranslationInput {
	text: string;
	sourceLanguage: string;
	targetLanguages: string[];
}

export interface TranslatedText {
	language: string;
	text: string;
}

export interface TextTranslationProvider {
	detectLanguage(input: LanguageDetectionInput): Promise<string>;
	translateText(input: TextTranslationInput): Promise<TranslatedText[]>;
}

export interface PreparedTextTranslations {
	originalLanguage: string;
	translations: TranslatedText[];
}

const requireLanguage = (language: string, field: string) => {
	const canonical = canonicalizeLanguage(language);
	if (!canonical) throw new Error(`Translation provider returned an invalid ${field}`);
	return canonical;
};

const uniqueLanguages = (languages: string[]) => {
	const resolved = new Map<string, string>();
	for (const language of languages) {
		const canonical = requireLanguage(language, 'language');
		resolved.set(canonical.toLowerCase(), canonical);
	}
	return [...resolved.values()];
};

/**
 * Provider used by local development. It exercises the complete persistence and display flow
 * without sending participant-authored text to an external service.
 */
export const developmentTextTranslationProvider: TextTranslationProvider = {
	async detectLanguage({ fallbackLanguage }) {
		return fallbackLanguage;
	},
	async translateText({ text, targetLanguages }) {
		return targetLanguages.map((language) => ({ language, text }));
	}
};

export const createTextTranslationService = (
	provider?: TextTranslationProvider,
	options: { onError?: (cause: unknown) => void } = {}
) => ({
	async detectLanguage(input: LanguageDetectionInput) {
		const fallbackLanguage = requireLanguage(input.fallbackLanguage, 'fallback language');
		if (!provider) return fallbackLanguage;
		return requireLanguage(
			await provider.detectLanguage({ ...input, fallbackLanguage }),
			'language'
		);
	},

	async translateText(input: TextTranslationInput) {
		const sourceLanguage = requireLanguage(input.sourceLanguage, 'source language');
		const targets = uniqueLanguages(input.targetLanguages).filter(
			(language) => language.toLowerCase() !== sourceLanguage.toLowerCase()
		);
		if (!provider || targets.length === 0) return [];

		const translated = await provider.translateText({
			...input,
			sourceLanguage,
			targetLanguages: targets
		});
		const expectedTargets = new Map(targets.map((language) => [language.toLowerCase(), language]));
		const results = new Map<string, TranslatedText>();
		for (const result of translated) {
			const language = requireLanguage(result.language, 'translation language');
			const expectedLanguage = expectedTargets.get(language.toLowerCase());
			if (!expectedLanguage || results.has(language.toLowerCase()) || !result.text.trim()) {
				throw new Error('Translation provider returned an invalid translation set');
			}
			results.set(language.toLowerCase(), { language: expectedLanguage, text: result.text });
		}
		if (results.size !== expectedTargets.size) {
			throw new Error('Translation provider did not return every requested language');
		}
		return targets.map((language) => results.get(language.toLowerCase())!);
	},

	/**
	 * Machine translation is best effort: a provider outage, timeout, or invalid response keeps the
	 * original text (and any language already detected) and reports the cause to `onError`.
	 * Pass `detectLanguage: false` when the source language is already known.
	 */
	async prepareText(
		input: LanguageDetectionInput & { targetLanguages: string[]; detectLanguage?: boolean }
	) {
		let originalLanguage = requireLanguage(input.fallbackLanguage, 'fallback language');
		try {
			if (input.detectLanguage !== false) originalLanguage = await this.detectLanguage(input);
			return {
				originalLanguage,
				translations: await this.translateText({
					text: input.text,
					sourceLanguage: originalLanguage,
					targetLanguages: input.targetLanguages
				})
			} satisfies PreparedTextTranslations;
		} catch (cause) {
			options.onError?.(cause);
			return { originalLanguage, translations: [] } satisfies PreparedTextTranslations;
		}
	}
});

export type TextTranslationService = ReturnType<typeof createTextTranslationService>;
