import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import * as m from '$lib/paraglide/messages';
import { getLocale, overwriteGetLocale, type Locale } from '$lib/paraglide/runtime';
import AggregateCardOutput from './aggregate-card-output.svelte';

const settings = JSON.parse(readFileSync('project.inlang/settings.json', 'utf8')) as {
	baseLocale: Locale;
	locales: Locale[];
};
const domains = ['analysis-workspace', 'report-card-output'];
const messages = (domain: string, locale: Locale) => {
	const data = JSON.parse(
		readFileSync(`messages/conversation/${domain}/${locale}.json`, 'utf8')
	) as Record<string, string>;
	delete data.$schema;
	return data;
};
const placeholders = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const originalGetLocale = getLocale;
afterEach(() => overwriteGetLocale(originalGetLocale));

describe('report output localization', () => {
	it.each(domains)('keeps every configured locale and placeholder complete in %s', (domain) => {
		const base = messages(domain, settings.baseLocale);
		for (const locale of settings.locales) {
			const translated = messages(domain, locale);
			expect(Object.keys(translated).sort()).toEqual(Object.keys(base).sort());
			for (const [key, value] of Object.entries(base)) {
				expect(translated[key].trim()).not.toBe('');
				expect(placeholders(translated[key])).toEqual(placeholders(value));
			}
		}
	});

	it.each(settings.locales)(
		'renders frozen aggregates in %s without translating authored descriptors',
		(locale) => {
			overwriteGetLocale(() => locale);
			const { body } = render(AggregateCardOutput, {
				props: {
					output: {
						status: 'available',
						resultId: 'frozen-result',
						unavailableCardIds: ['missing-private-id'],
						outputs: [
							{
								schemaVersion: 1,
								card: {
									id: 'frozen-card',
									number: 1,
									kind: 'rating',
									prompt: 'Authored frozen prompt',
									choices: [{ value: '1', label: 'Authored choice' }],
									lowLabel: 'Authored low endpoint',
									highLabel: 'Authored high endpoint'
								},
								participantCount: 4,
								submittedCount: 2,
								answeredCount: 2,
								otherCount: 0,
								buckets: [{ value: '1', count: 2 }],
								rating: { min: 1, max: 5, count: 2, sum: 6, mean: 3 }
							}
						]
					}
				}
			});
			expect(body).toContain(m.conversation_report_card_output_title());
			expect(body).toContain(
				m.conversation_report_card_output_counts({ participants: 4, submitted: 2, answered: 2 })
			);
			expect(body).toContain(
				m.conversation_report_card_output_mean({ mean: '3.00', count: 2, min: 1, max: 5 })
			);
			expect(body).toContain(m.conversation_report_card_output_unavailable({ count: 1 }));
			for (const content of [
				'Authored frozen prompt',
				'Authored choice',
				'Authored low endpoint',
				'Authored high endpoint'
			]) {
				expect(body).toContain(content);
			}
			expect(body).toContain('2 / 4 · 50%');
			expect(body).not.toContain('missing-private-id');
		}
	);
});
