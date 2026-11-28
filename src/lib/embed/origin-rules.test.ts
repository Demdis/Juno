import { describe, expect, it } from 'vitest';
import {
	effectiveFrameAncestors,
	intersectOriginPolicies,
	matchOriginPolicy,
	normalizeOriginPolicy,
	originRuleMatches,
	parseOriginRule,
	serializeFrameAncestors
} from './origin-rules';

const allowlist = (...rules: string[]) => normalizeOriginPolicy({ mode: 'allowlist', rules });

describe('origin rule parsing', () => {
	it('canonicalizes exact origins', () => {
		expect(parseOriginRule(' HTTPS://EXAMPLE.COM:443/ ')).toMatchObject({
			kind: 'exact',
			value: 'https://example.com',
			hostname: 'example.com',
			port: ''
		});
		expect(parseOriginRule('https://bücher.example')).toMatchObject({
			value: 'https://xn--bcher-kva.example'
		});
		expect(parseOriginRule('https://example.org.').value).toBe('https://example.org');
	});

	it('allows HTTP only on loopback development hosts', () => {
		expect(parseOriginRule('http://localhost:5173').value).toBe('http://localhost:5173');
		expect(parseOriginRule('http://app.localhost:4173').value).toBe('http://app.localhost:4173');
		expect(parseOriginRule('http://127.20.30.40:8080').value).toBe('http://127.20.30.40:8080');
		expect(parseOriginRule('http://[::1]:5173').value).toBe('http://[::1]:5173');
		expect(() => parseOriginRule('http://example.org')).toThrow(/loopback/);
		expect(() => parseOriginRule('http://192.168.1.2')).toThrow(/loopback/);
	});

	it('rejects non-origin and unsafe URL forms', () => {
		for (const value of [
			'null',
			'example.org',
			'ftp://example.org',
			'https://user@example.org',
			'https://example.org/path',
			'https://example.org?query=1',
			'https://example.org/#fragment'
		]) {
			expect(() => parseOriginRule(value), value).toThrow();
		}
	});

	it('canonicalizes controlled wildcard rules', () => {
		expect(parseOriginRule('HTTPS://*.Example.org:443')).toEqual({
			kind: 'wildcard',
			value: 'https://*.example.org',
			scheme: 'https',
			hostname: 'example.org',
			port: ''
		});
		expect(parseOriginRule('https://*.example.org:8443').value).toBe('https://*.example.org:8443');
	});

	it('rejects broad or malformed wildcard rules', () => {
		for (const value of [
			'http://*.example.org',
			'https://*example.org',
			'https://example.*',
			'https://*.com',
			'https://*.co.uk',
			'https://*.github.io',
			'https://*.k12.ak.us',
			'https://*.s3.amazonaws.com',
			'https://*.localhost',
			'https://*.127.0.0.1',
			'https://*.*.example.org'
		]) {
			expect(() => parseOriginRule(value), value).toThrow();
		}
	});
});

describe('origin matching and policy metadata', () => {
	it('matches exact origins after canonicalization', () => {
		const rule = parseOriginRule('https://example.org');
		expect(originRuleMatches(rule, 'https://EXAMPLE.org:443')).toBe(true);
		expect(originRuleMatches(rule, 'https://example.org:8443')).toBe(false);
		expect(originRuleMatches(rule, 'https://sub.example.org')).toBe(false);
		expect(originRuleMatches(rule, 'not an origin')).toBe(false);
	});

	it('matches only proper subdomains with the same scheme and port', () => {
		const rule = parseOriginRule('https://*.example.org:8443');
		expect(originRuleMatches(rule, 'https://a.example.org:8443')).toBe(true);
		expect(originRuleMatches(rule, 'https://deep.a.example.org:8443')).toBe(true);
		expect(originRuleMatches(rule, 'https://example.org:8443')).toBe(false);
		expect(originRuleMatches(rule, 'https://badexample.org:8443')).toBe(false);
		expect(originRuleMatches(rule, 'https://a.example.org')).toBe(false);
	});

	it('marks host identifiers eligible only through an effective exact rule', () => {
		const policy = allowlist('https://*.example.org', 'https://id.example.org');
		expect(matchOriginPolicy(policy, 'https://id.example.org')).toMatchObject({
			allowed: true,
			matchedBy: 'exact',
			exactMatchEligible: true
		});
		expect(matchOriginPolicy(policy, 'https://other.example.org')).toMatchObject({
			allowed: true,
			matchedBy: 'wildcard',
			exactMatchEligible: false
		});
		expect(
			matchOriginPolicy(normalizeOriginPolicy({ mode: 'anywhere' }), 'https://example.net')
		).toMatchObject({ allowed: true, matchedBy: 'anywhere', exactMatchEligible: false });
	});

	it('rejects invalid origins and disabled policies', () => {
		expect(matchOriginPolicy(allowlist('https://example.org'), 'null').allowed).toBe(false);
		expect(
			matchOriginPolicy(normalizeOriginPolicy({ mode: 'disabled' }), 'https://example.org').allowed
		).toBe(false);
	});
});

describe('policy normalization, intersection, and CSP', () => {
	it('deduplicates and sorts canonical allowlists', () => {
		const policy = allowlist(
			'https://z.example.org',
			'https://EXAMPLE.org:443/',
			'https://example.org'
		);
		expect(policy.rules.map((rule) => rule.value)).toEqual([
			'https://example.org',
			'https://z.example.org'
		]);
		expect(allowlist().mode).toBe('disabled');
	});

	it('uses disabled as zero and anywhere as the intersection identity', () => {
		const exact = allowlist('https://example.org');
		expect(intersectOriginPolicies(normalizeOriginPolicy({ mode: 'anywhere' }), exact)).toBe(exact);
		expect(intersectOriginPolicies(exact, normalizeOriginPolicy({ mode: 'anywhere' }))).toBe(exact);
		expect(intersectOriginPolicies(exact, normalizeOriginPolicy({ mode: 'disabled' })).mode).toBe(
			'disabled'
		);
	});

	it('narrows wildcard and exact rules in either policy', () => {
		const broad = allowlist('https://*.example.org');
		const narrow = allowlist('https://*.team.example.org');
		expect(intersectOriginPolicies(broad, narrow).rules.map((rule) => rule.value)).toEqual([
			'https://*.team.example.org'
		]);
		expect(
			intersectOriginPolicies(broad, allowlist('https://host.example.org')).rules.map(
				(rule) => rule.value
			)
		).toEqual(['https://host.example.org']);
		expect(
			intersectOriginPolicies(allowlist('https://host.example.org'), broad).rules.map(
				(rule) => rule.value
			)
		).toEqual(['https://host.example.org']);
	});

	it('does not intersect siblings, schemes, or different ports', () => {
		expect(
			intersectOriginPolicies(
				allowlist('https://*.one.example.org'),
				allowlist('https://*.two.example.org')
			).mode
		).toBe('disabled');
		expect(
			intersectOriginPolicies(
				allowlist('https://*.example.org'),
				allowlist('https://*.example.org:8443')
			).mode
		).toBe('disabled');
	});

	it('serializes deterministic frame-ancestors values', () => {
		expect(serializeFrameAncestors(normalizeOriginPolicy({ mode: 'disabled' }))).toBe("'none'");
		expect(serializeFrameAncestors(normalizeOriginPolicy({ mode: 'anywhere' }))).toBe('https:');
		expect(
			serializeFrameAncestors(allowlist('https://b.example.org', 'https://*.example.org'))
		).toBe('https://*.example.org https://b.example.org');
		expect(
			effectiveFrameAncestors(
				allowlist('https://*.example.org'),
				allowlist('https://embed.example.org')
			)
		).toBe('https://embed.example.org');
	});
});
