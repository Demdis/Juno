import { describe, expect, it } from 'vitest';
import { resolveConversationLanguages } from './conversation-languages';

describe('conversation language catalog', () => {
	it('accepts and deduplicates predefined languages', () => {
		expect(resolveConversationLanguages(['en', 'cs', 'sk', 'pl', 'hu', 'cs'])).toEqual([
			'en',
			'cs',
			'sk',
			'pl',
			'hu'
		]);
	});

	it('requires at least one language', () => {
		expect(resolveConversationLanguages([])).toBeNull();
	});

	it('rejects arbitrary language values', () => {
		expect(resolveConversationLanguages(['made-up'])).toBeNull();
	});
});
