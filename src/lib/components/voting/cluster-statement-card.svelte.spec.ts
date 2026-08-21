import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ClusterStatementCard from './cluster-statement-card.svelte';

const props = {
	variant: 'consensus' as const,
	text: 'Public institutions should explain their decisions clearly.',
	groups: [{ clusterId: 'group-a', label: 'Group A', percentage: 0.8 }],
	clusters: [{ id: 'group-a', label: 'Group A' }],
	meanAgreementPercentage: 0.8
};

describe('ClusterStatementCard', () => {
	it('flips back when the expanded card body is clicked', async () => {
		await render(ClusterStatementCard, props);

		await page.getByText(props.text).click();
		const back = page.getByRole('button', { name: 'Hide group agreement' });
		await expect.element(back).toBeVisible();

		await back.click();
		await expect.element(page.getByText(props.text)).toBeVisible();
	});
});
