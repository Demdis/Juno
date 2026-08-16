import { describe, expect, it } from 'vitest';
import {
	normalizeConversationSurfaceContent,
	resolveConversationSurfaceContent
} from './conversation-surface-content';

describe('conversation surface content', () => {
	it('normalizes only configured languages and empty values', () => {
		expect(
			normalizeConversationSurfaceContent(
				{
					en: { headerMarkdown: ' Header ', footerMarkdown: '' },
					cs: { headerMarkdown: null, footerMarkdown: ' Footer ' },
					pl: { headerMarkdown: 'ignored', footerMarkdown: null }
				},
				['en', 'cs']
			)
		).toEqual({
			en: { headerMarkdown: 'Header', footerMarkdown: null },
			cs: { headerMarkdown: null, footerMarkdown: 'Footer' }
		});
	});

	it('falls back independently to default-language fields', () => {
		expect(
			resolveConversationSurfaceContent(
				{
					en: { headerMarkdown: 'English header', footerMarkdown: 'English footer' },
					cs: { headerMarkdown: 'České záhlaví', footerMarkdown: null }
				},
				'cs',
				'en'
			)
		).toEqual({
			headerMarkdown: 'České záhlaví',
			footerMarkdown: 'English footer'
		});
	});

	it('returns empty content when no localized content exists', () => {
		expect(resolveConversationSurfaceContent({}, 'cs', 'en')).toEqual({
			headerMarkdown: null,
			footerMarkdown: null
		});
	});
});
