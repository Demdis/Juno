import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ClusterReportCard from './cluster-report-card.svelte';
import ClusterStatementResults from './cluster-statement-results.svelte';
import type { ConversationClusterStatementResults } from '$lib/conversation-voting/contracts';

const provenance = { sourceSlug: 'publisher', channel: 'Článok & newsletter' };

describe('report card provenance prop', () => {
	it('keeps legacy callers untracked when optional provenance is absent', async () => {
		await render(ClusterReportCard, { organizationSlug: 'demo', conversationSlug: 'discussion' });
		await expect
			.element(page.getByRole('link'))
			.toHaveAttribute('href', '/o/demo/c/discussion/report');
	});

	it('encodes source and channel without carrying identity credentials', async () => {
		await render(ClusterReportCard, {
			organizationSlug: 'demo',
			conversationSlug: 'discussion',
			provenance: {
				...provenance,
				token: 'secret',
				resumeCredential: 'secret'
			} as typeof provenance
		});
		const href = page.getByRole('link').element().getAttribute('href')!;
		const url = new URL(href, location.origin);
		expect(url.pathname).toBe('/o/demo/c/discussion/report');
		expect([...url.searchParams.keys()]).toEqual(['channel', 'source']);
		expect(url.searchParams.get('channel')).toBe(provenance.channel);
		expect(url.searchParams.get('source')).toBe('publisher');
	});

	it('passes optional provenance through the cluster results report descriptor', async () => {
		const results = {
			clusters: [],
			groups: [],
			consensusStatements: [
				{ statementId: 'statement', text: 'Example', groups: [], meanAgreementPercentage: 50 }
			]
		} as unknown as ConversationClusterStatementResults;
		await render(ClusterStatementResults, {
			results,
			clusters: [],
			selectedLanguage: 'en',
			report: { organizationSlug: 'demo', conversationSlug: 'discussion', provenance }
		});
		const href = document
			.querySelector('[data-slot="cluster-report-card"] a')!
			.getAttribute('href')!;
		expect(new URL(href, location.origin).searchParams.get('channel')).toBe(provenance.channel);
		expect(new URL(href, location.origin).searchParams.get('source')).toBe('publisher');
	});
});
