export const conversationLanguageOptions = [
	{ code: 'en', label: 'English' },
	{ code: 'cs', label: 'Čeština' },
	{ code: 'sk', label: 'Slovenčina' },
	{ code: 'pl', label: 'Polski' },
	{ code: 'hu', label: 'Magyar' },
	{ code: 'uk', label: 'Українська' }
] as const;

export type ConversationLanguageCode = (typeof conversationLanguageOptions)[number]['code'];

const supportedLanguageCodes = new Set<string>(
	conversationLanguageOptions.map((language) => language.code)
);

/**
 * Resolve one or more form values against the platform-owned language catalog.
 * This content-language catalog is independent from Paraglide's platform UI locales.
 */
export function resolveConversationLanguages(values: FormDataEntryValue[]): string[] | null {
	const selected = new Set<string>();
	for (const value of values) {
		if (typeof value !== 'string' || !supportedLanguageCodes.has(value)) return null;
		selected.add(value);
	}
	return selected.size > 0 ? [...selected] : null;
}

export function resolveConversationLanguage(value: FormDataEntryValue | null): string | null {
	if (typeof value !== 'string' || !supportedLanguageCodes.has(value)) return null;
	return value;
}

export function conversationContentLanguages(conversation: {
	defaultLanguage: string;
	additionalLanguages: string[];
}): string[] {
	return (
		resolveConversationLanguages([
			conversation.defaultLanguage,
			...conversation.additionalLanguages
		]) ?? []
	);
}

export function preferredStatementLanguage(languages: readonly string[]): string {
	return languages.find((language) => language === 'en') ?? languages[0] ?? 'en';
}
