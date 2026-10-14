import { describe, expect, it } from 'vitest';
import {
	conversationContentLanguages,
	preferredStatementLanguage,
	resolveConversationLanguage,
	resolveConversationLanguages
} from './conversation-languages';

describe('conversation language catalog', () => {
	it('accepts and deduplicates predefined languages', () => {
		expect(resolveConversationLanguages(['en', 'cs', 'sk', 'pl', 'hu', 'uk', 'cs'])).toEqual([
			'en',
			'cs',
			'sk',
			'pl',
			'hu',
			'uk'
		]);
	});

	it('requires at least one language', () => {
		expect(resolveConversationLanguages([])).toBeNull();
	});

	it('rejects arbitrary language values', () => {
		expect(resolveConversationLanguages(['made-up'])).toBeNull();
	});

	it('accepts a single catalog language', () => {
		expect(resolveConversationLanguage('sk')).toBe('sk');
		expect(resolveConversationLanguage('uk')).toBe('uk');
		expect(resolveConversationLanguage('made-up')).toBeNull();
	});

	it('lists unique conversation languages in configured order', () => {
		expect(
			conversationContentLanguages({
				defaultLanguage: 'sk',
				additionalLanguages: ['en', 'sk', 'cs']
			})
		).toEqual(['sk', 'en', 'cs']);
	});

	it('prefers English when the conversation includes it', () => {
		expect(preferredStatementLanguage(['sk', 'en'])).toBe('en');
		expect(preferredStatementLanguage(['sk', 'cs'])).toBe('sk');
	});
});
