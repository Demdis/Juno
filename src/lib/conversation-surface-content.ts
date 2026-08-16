import { selectPreferredLanguage } from '$lib/language-preference';

export type ConversationSurface = 'voting' | 'report';

export interface ConversationSurfaceContent {
	headerMarkdown: string | null;
	footerMarkdown: string | null;
}

export type LocalizedConversationSurfaceContent = Record<string, ConversationSurfaceContent>;

export const emptyConversationSurfaceContent = (): ConversationSurfaceContent => ({
	headerMarkdown: null,
	footerMarkdown: null
});

export function normalizeConversationSurfaceContent(
	content: LocalizedConversationSurfaceContent,
	languages: string[]
): LocalizedConversationSurfaceContent {
	return Object.fromEntries(
		languages.map((language) => {
			const localized = content[language];
			return [
				language,
				{
					headerMarkdown: localized?.headerMarkdown?.trim() || null,
					footerMarkdown: localized?.footerMarkdown?.trim() || null
				}
			];
		})
	);
}

export function resolveConversationSurfaceContent(
	content: LocalizedConversationSurfaceContent,
	language: string,
	defaultLanguage: string
): ConversationSurfaceContent {
	const availableLanguages = Object.keys(content);
	const resolvedLanguage = selectPreferredLanguage([language], availableLanguages, defaultLanguage);
	const localized = content[resolvedLanguage];
	const fallback = content[defaultLanguage];
	return {
		headerMarkdown: localized?.headerMarkdown ?? fallback?.headerMarkdown ?? null,
		footerMarkdown: localized?.footerMarkdown ?? fallback?.footerMarkdown ?? null
	};
}
