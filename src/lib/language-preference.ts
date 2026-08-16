export function canonicalizeLanguage(value: string): string | null {
	try {
		return Intl.getCanonicalLocales(value.trim())[0] ?? null;
	} catch {
		return null;
	}
}

export function canonicalizeLanguageList(values: string[]): string[] | null {
	const languages = new Map<string, string>();
	for (const value of values) {
		const canonical = canonicalizeLanguage(value);
		if (!canonical) return null;
		languages.set(canonical.toLowerCase(), canonical);
	}
	return [...languages.values()];
}

export function parseAcceptLanguage(value: string | null): string[] {
	if (!value) return [];
	return value
		.split(',')
		.map((part, index) => {
			const [tag, ...parameters] = part.trim().split(';');
			const qualityParameter = parameters.find((parameter) => parameter.trim().startsWith('q='));
			const quality = qualityParameter ? Number.parseFloat(qualityParameter.trim().slice(2)) : 1;
			return {
				language: tag === '*' ? null : canonicalizeLanguage(tag),
				quality: Number.isFinite(quality) ? quality : 0,
				index
			};
		})
		.filter(
			(entry): entry is { language: string; quality: number; index: number } =>
				Boolean(entry.language) && entry.quality > 0
		)
		.sort((left, right) => right.quality - left.quality || left.index - right.index)
		.map((entry) => entry.language);
}

export function getLanguageDisplayName(language: string, displayLocale = 'en'): string {
	try {
		return new Intl.DisplayNames([displayLocale], { type: 'language' }).of(language) ?? language;
	} catch {
		return language;
	}
}

export function selectPreferredLanguage(
	preferences: string[],
	availableLanguages: string[],
	fallback: string
): string {
	const available = new Map(
		availableLanguages.flatMap((language) => {
			const canonical = canonicalizeLanguage(language);
			return canonical ? [[canonical.toLowerCase(), language] as const] : [];
		})
	);

	for (const preference of preferences) {
		const canonical = canonicalizeLanguage(preference)?.toLowerCase();
		if (!canonical) continue;
		const exact = available.get(canonical);
		if (exact) return exact;
		const base = canonical.split('-')[0];
		const baseMatch = [...available].find(([language]) => language.split('-')[0] === base);
		if (baseMatch) return baseMatch[1];
	}

	return available.get(canonicalizeLanguage(fallback)?.toLowerCase() ?? '') ?? fallback;
}
