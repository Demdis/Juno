import { describe, expect, it } from 'vitest';
import { buildConversationLink } from './conversation-link';

describe('buildConversationLink', () => {
	it.each([
		['direct', {}, '/o/demo/c/example'],
		['source', { sourceSlug: ' daily-news ' }, '/o/demo/c/example?source=daily-news'],
		['channel', { channel: ' Instagram ' }, '/o/demo/c/example?channel=Instagram'],
		[
			'source and channel',
			{ sourceSlug: 'daily-news', channel: 'email newsletter' },
			'/o/demo/c/example?channel=email+newsletter&source=daily-news'
		]
	])('builds a %s link', (_, input, expected) => {
		expect(buildConversationLink('/o/demo/c/example', input)).toBe(expected);
	});

	it('encodes Unicode and reserved channel text canonically', () => {
		expect(buildConversationLink('/o/demo/c/example', { channel: 'E-mail & tlač' })).toBe(
			'/o/demo/c/example?channel=E-mail+%26+tla%C4%8D'
		);
	});

	it('replaces stale attribution while preserving unrelated safe query and fragment data', () => {
		expect(
			buildConversationLink('/o/demo/c/example?view=compact&source=old&channel=old#results', {
				sourceSlug: 'new'
			})
		).toBe('/o/demo/c/example?source=new&view=compact#results');
	});

	it('accepts the channel boundary and rejects oversized values', () => {
		expect(buildConversationLink('/o/demo/c/example', { channel: 'x'.repeat(200) })).toContain(
			`channel=${'x'.repeat(200)}`
		);
		expect(() => buildConversationLink('/o/demo/c/example', { channel: 'x'.repeat(201) })).toThrow(
			'Channel must be at most 200 characters'
		);
	});

	it.each([
		'https://attacker.example/o/demo/c/example',
		'//attacker.example/o/demo/c/example',
		'/admin',
		'/o/demo/admin/conversations/example'
	])('rejects an arbitrary destination: %s', (destination) => {
		expect(() => buildConversationLink(destination)).toThrow();
	});
});
