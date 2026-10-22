import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Slovak platform copy calls statements "názor"/"názory" (ticket 06). Organization-authored content
// lives outside these catalogs and is deliberately not checked.
const slovakCatalogs = globSync('messages/**/sk.json');

const strings = (value: unknown): string[] =>
	typeof value === 'string'
		? [value]
		: Array.isArray(value)
			? value.flatMap(strings)
			: value && typeof value === 'object'
				? Object.values(value).flatMap(strings)
				: [];

describe('Slovak opinion terminology', () => {
	it('finds the Slovak catalogs', () => {
		expect(slovakCatalogs.length).toBeGreaterThan(10);
	});

	it.each(slovakCatalogs)('uses no "výrok" forms in %s', (file) => {
		const catalog = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
		const offending = Object.entries(catalog)
			.filter(([key]) => key !== '$schema')
			.filter(([, value]) => strings(value).some((text) => /výrok/i.test(text)))
			.map(([key]) => key);
		expect(offending).toEqual([]);
	});
});
