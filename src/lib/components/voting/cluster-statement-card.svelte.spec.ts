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

	it('presents a skip-defined statement with skip percentages', async () => {
		await render(ClusterStatementCard, {
			...props,
			variant: 'group',
			groupId: 'group-a',
			groupLabel: 'Group A',
			groups: [{ clusterId: 'group-a', label: 'Group A', percentage: 0.5, skipPercentage: 0.5 }],
			skipPercentage: 0.5,
			agreementCoefficient: 0,
			disagreementCoefficient: 0,
			skipCoefficient: 0.25
		});

		await expect.element(page.getByText('Group A was more likely to skip…')).toBeVisible();
		await expect
			.element(page.getByRole('img', { name: 'Skipping by opinion group' }).first())
			.toBeVisible();

		await page.getByText(props.text).click();
		await expect.element(page.getByText('50% of Group A skipped this statement')).toBeVisible();
	});
});
