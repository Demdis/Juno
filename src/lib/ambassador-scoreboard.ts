import { selectPreferredLanguage } from '$lib/language-preference';

export const AMBASSADOR_SCOREBOARD_TITLE_MAX_LENGTH = 200;
export const AMBASSADOR_SCOREBOARD_DESCRIPTION_MAX_LENGTH = 20_000;
export const AMBASSADOR_SCOREBOARD_MAX_HIGHLIGHTED = 100;
export const AMBASSADOR_SCOREBOARD_DEFAULT_HIGHLIGHTED = 3;

export interface AmbassadorScoreboardText {
	title: string | null;
	descriptionMarkdown: string | null;
}

/** Organization-authored scoreboard copy, keyed by conversation content language. */
export type LocalizedAmbassadorScoreboardText = Record<string, AmbassadorScoreboardText>;

export interface AmbassadorScoreboardEntry {
	sourceId: string;
	name: string;
	votes: number;
}

export const ambassadorScoreboardPath = (organizationSlug: string, conversationSlug: string) =>
	`/o/${encodeURIComponent(organizationSlug)}/c/${encodeURIComponent(conversationSlug)}/scoreboard`;

/** Keeps only the conversation's languages and drops blank values. */
export function normalizeAmbassadorScoreboardText(
	content: LocalizedAmbassadorScoreboardText,
	languages: string[]
): LocalizedAmbassadorScoreboardText {
	return Object.fromEntries(
		languages.flatMap((language) => {
			const title = content[language]?.title?.trim() || null;
			const descriptionMarkdown = content[language]?.descriptionMarkdown?.trim() || null;
			return title || descriptionMarkdown ? [[language, { title, descriptionMarkdown }]] : [];
		})
	);
}

/** Each field falls back to the conversation's default language independently. */
export function resolveAmbassadorScoreboardText(
	content: LocalizedAmbassadorScoreboardText,
	language: string,
	defaultLanguage: string
): AmbassadorScoreboardText {
	const resolvedLanguage = selectPreferredLanguage(
		[language],
		Object.keys(content),
		defaultLanguage
	);
	const localized = content[resolvedLanguage];
	const fallback = content[defaultLanguage];
	return {
		title: localized?.title ?? fallback?.title ?? null,
		descriptionMarkdown: localized?.descriptionMarkdown ?? fallback?.descriptionMarkdown ?? null
	};
}
