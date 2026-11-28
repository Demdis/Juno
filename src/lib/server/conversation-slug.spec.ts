import { describe, expect, it } from 'vitest';
import { conversationSlugFromTitle } from './conversation-slug';

describe('conversationSlugFromTitle', () => {
	it('removes a trailing separator after truncating long titles', () => {
		expect(
			conversationSlugFromTitle(
				'Aké východiská sú kľúčové pre tvorbu stratégie na Q4/26-Q3/27 a máme na nich zhodu?'
			)
		).toBe('ake-vychodiska-su-klucove-pre-tvorbu-strategie-na-q4-26-q3-27-a');
	});

	it('normalizes ordinary titles', () => {
		expect(conversationSlugFromTitle('  Public life & democracy  ')).toBe('public-life-democracy');
	});
});
