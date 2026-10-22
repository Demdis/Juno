import { describe, expect, it } from 'vitest';
import {
	conversationProvenanceFromUrl,
	withConversationProvenance
} from './conversation-provenance';

const sensitive =
	'&resumeCredential=secret&token=secret&parentOrigin=https://host.test&externalSubject=secret&sourceId=forged&participantId=forged';

describe('conversation navigation provenance hints', () => {
	it('retains only source and channel across report, reload, and return with encoding intact', () => {
		const voting = new URL(
			`https://juno.test/o/demo/c/discussion?source=publisher&channel=${encodeURIComponent('Článok / newsletter & QR?')}${sensitive}`
		);
		const report = withConversationProvenance(
			'/o/demo/c/discussion/report',
			conversationProvenanceFromUrl(voting)
		);
		const reloadedReport = new URL(report, voting.origin);
		const returned = withConversationProvenance(
			'/o/demo/c/discussion',
			conversationProvenanceFromUrl(reloadedReport)
		);
		expect(new URL(returned, voting.origin).searchParams.get('channel')).toBe(
			'Článok / newsletter & QR?'
		);
		expect(new URL(returned, voting.origin).searchParams.get('source')).toBe('publisher');
		expect([...reloadedReport.searchParams.keys()]).toEqual(['channel', 'source']);
		expect(new URL(returned, voting.origin).search).toBe(reloadedReport.search);
	});

	it('strips unrelated base-path query and fragments, even if extra properties are supplied', () => {
		const hints = {
			sourceSlug: 'publisher',
			channel: 'email',
			resumeCredential: 'secret',
			token: 'secret'
		};
		expect(
			withConversationProvenance(
				'/o/demo/c/discussion/report?token=secret#resumeCredential=secret',
				hints
			)
		).toBe('/o/demo/c/discussion/report?channel=email&source=publisher');
	});

	it('supports untracked callers, blank hints, and bounded channels without rejecting participation', () => {
		expect(withConversationProvenance('/o/demo/c/discussion/report')).toBe(
			'/o/demo/c/discussion/report'
		);
		expect(
			withConversationProvenance('/o/demo/c/discussion', { sourceSlug: '  ', channel: '  ' })
		).toBe('/o/demo/c/discussion');
		expect(
			new URL(
				withConversationProvenance('/o/demo/c/discussion', { channel: 'x'.repeat(205) }),
				'https://juno.test'
			).searchParams.get('channel')
		).toHaveLength(200);
	});

	it.each(['https://evil.test/o/demo/c/discussion', '//evil.test/path', '/\\evil.test/path'])(
		'rejects nonlocal destinations: %s',
		(path) => {
			expect(() => withConversationProvenance(path, { sourceSlug: 'publisher' })).toThrow();
		}
	);
});
