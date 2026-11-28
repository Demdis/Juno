import { describe, expect, it } from 'vitest';
import { buildEmbedLoaderMarkup, parseOriginLines, summarizeEmbedOrigins } from './administration';

describe('embed administration composition', () => {
	it('parses multiline form values without treating commas as origin separators', () => {
		expect(parseOriginLines(' https://example.org\n\nhttps://*.partner.example.org ')).toEqual([
			'https://example.org',
			'https://*.partner.example.org'
		]);
	});

	it('shows organization, placement, host, and effective origin policies', () => {
		const summary = summarizeEmbedOrigins({
			policy: {
				mode: 'allowlist',
				originRules: ['https://example.org', 'https://*.partner.example.org']
			},
			host: {
				status: 'active',
				identityMode: 'host_provided',
				exactOrigins: ['https://example.org', 'https://news.partner.example.org']
			},
			placementRules: ['https://example.org', 'https://*.partner.example.org']
		});
		expect(summary).toEqual({
			organization: 'https://*.partner.example.org https://example.org',
			host: 'https://example.org https://news.partner.example.org',
			placement: 'https://*.partner.example.org https://example.org',
			effective: 'https://example.org https://news.partner.example.org',
			hostIdentityEligibleOrigins: ['https://example.org']
		});
	});

	it('reports disabled and anywhere policies clearly', () => {
		expect(
			summarizeEmbedOrigins({ policy: null, host: null, placementRules: null }).effective
		).toBe("'none'");
		expect(
			summarizeEmbedOrigins({
				policy: { mode: 'anywhere', originRules: [] },
				host: null,
				placementRules: null
			})
		).toMatchObject({ effective: 'https:', hostIdentityEligibleOrigins: [] });
	});

	it('builds loader markup from real slugs and the opaque locator with escaped attributes', () => {
		expect(
			buildEmbedLoaderMarkup({
				baseUrl: 'https://juno.example/',
				organizationSlug: 'demdis',
				conversationSlug: 'public-life',
				locator: 'opaque_locator-42'
			})
		).toBe(
			'<script src="https://juno.example/embed/v2.js" data-juno-organization="demdis" data-juno-conversation="public-life" data-juno-embed="opaque_locator-42" async></script>'
		);
	});
});
