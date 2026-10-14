import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import settings from '../../project.inlang/settings.json';
import * as m from './paraglide/messages';

const root = resolve(import.meta.dirname, '../..');
const readMessages = (pattern: string, locale: string): Record<string, unknown> =>
	JSON.parse(readFileSync(resolve(root, pattern.replace('{locale}', locale)), 'utf8'));
const messageKeys = (messages: Record<string, unknown>) =>
	Object.keys(messages)
		.filter((key) => key !== '$schema')
		.sort();
const placeholders = (message: string) =>
	[...message.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe('Ukrainian interface translations', () => {
	it('registers Ukrainian as a supported UI locale', () => {
		expect(settings.locales).toContain('uk');
	});

	it.each([
		[1, 'голос', 'твердження'],
		[2, 'голоси', 'твердження'],
		[5, 'голосів', 'тверджень'],
		[21, 'голос', 'твердження']
	])('uses Ukrainian plural forms for %s', (count, votes, statements) => {
		expect(m.organization_admin_conversation_row_votes({ count }, { locale: 'uk' })).toBe(votes);
		expect(m.organization_admin_conversation_row_statements({ count }, { locale: 'uk' })).toBe(
			statements
		);
	});

	for (const pattern of settings['plugin.inlang.messageFormat'].pathPattern) {
		it(`fully translates ${pattern}`, () => {
			const english = readMessages(pattern, settings.baseLocale);
			const ukrainian = readMessages(pattern, 'uk');
			expect(messageKeys(ukrainian)).toEqual(messageKeys(english));
			for (const key of messageKeys(english)) {
				const source = english[key];
				const translated = ukrainian[key];
				if (typeof source === 'string') {
					expect(typeof translated, key).toBe('string');
					expect(String(translated).trim(), key).not.toBe('');
					expect(placeholders(String(translated)), key).toEqual(placeholders(source));
				} else {
					const variants = translated as Array<{
						declarations: string[];
						selectors: string[];
						match: Record<string, string>;
					}>;
					const sourceVariants = source as typeof variants;
					expect(Array.isArray(variants), key).toBe(true);
					expect(variants.length, key).toBe(sourceVariants.length);
					for (const [index, variant] of variants.entries()) {
						const original = sourceVariants[index];
						expect(variant.declarations, key).toEqual(original.declarations);
						expect(variant.selectors, key).toEqual(original.selectors);
						for (const match of Object.keys(original.match)) {
							expect(variant.match, key).toHaveProperty(match);
						}
						for (const value of Object.values(variant.match)) {
							expect(value.trim(), key).not.toBe('');
							expect(placeholders(value), key).toEqual(
								placeholders(Object.values(original.match)[0])
							);
						}
					}
				}
			}
		});
	}
});
