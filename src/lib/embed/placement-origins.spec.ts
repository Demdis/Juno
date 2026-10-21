import { describe, expect, it } from 'vitest';
import { hasPlacementDomains, normalizePlacementOrigins } from './placement-origins';
import { originRuleMatches, parseOriginRule } from './origin-rules';

describe('placement origins', () => {
	it('normalizes bare domains and HTTPS equivalents without combining apex and subdomain', () => {
		expect(
			normalizePlacementOrigins(['EXAMPLE.org', 'https://example.org:443/', 'www.example.org'])
		).toEqual(['https://example.org', 'https://www.example.org']);
		expect(
			originRuleMatches(
				parseOriginRule(normalizePlacementOrigins(['example.org'])[0]),
				'https://www.example.org'
			)
		).toBe(false);
		expect(
			originRuleMatches(
				parseOriginRule(normalizePlacementOrigins(['www.example.org'])[0]),
				'https://example.org'
			)
		).toBe(false);
	});
	it.each([
		null,
		undefined,
		[],
		[''],
		['null'],
		['https://*.example.org'],
		['http://localhost'],
		['http://example.org'],
		['//example.org'],
		['https://user:password@example.org'],
		['https://example.org/path'],
		['https://example..org'],
		['https://-bad.example.org'],
		['https://bad_.example.org'],
		['https://example.org/../'],
		['https://example.org?'],
		['https://example.org#'],
		['https://exa mple.org'],
		['https://example.org\\\\evil']
	])('rejects non-exact or malformed input %j', (input) => {
		expect(() => normalizePlacementOrigins(input)).toThrow();
		expect(hasPlacementDomains(input)).toBe(false);
	});
});
