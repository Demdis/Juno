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

	it('labels shared disagreement as negative consensus', async () => {
		await render(ClusterStatementCard, {
			...props,
			groups: [{ clusterId: 'group-a', label: 'Group A', percentage: 0.1 }],
			meanAgreementPercentage: 0.1
		});

		await expect.element(page.getByText('We disagree that:')).toBeVisible();
		await page.getByText(props.text).click();
		await expect
			.element(page.getByText('90% of participants disagree with this statement'))
			.toBeVisible();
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

	it('flips the detail face between percentages and vote counts', async () => {
		await render(ClusterStatementCard, {
			...props,
			variant: 'group',
			groupId: 'group-a',
			groupLabel: 'Group A',
			groups: [{ clusterId: 'group-a', label: 'Group A', percentage: 0.75 }],
			agreementPercentage: 0.75,
			agreementCoefficient: 0.5,
			disagreementCoefficient: 0,
			voteCounts: [{ clusterId: 'group-a', agree: 3, disagree: 1, skip: 2, participants: 8 }]
		});

		// The switch belongs to the detail face and stays inert until that face is shown.
		const toggle = page.getByRole('button', { name: 'Show vote counts' });
		expect(toggle.element().closest('[inert]')).not.toBeNull();

		await page.getByText(props.text).click();
		await expect.element(page.getByText('75% of Group A agreed with this statement')).toBeVisible();
		await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
		expect(toggle.element().closest('[inert]')).toBeNull();

		await toggle.click();
		await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
		await expect.element(page.getByText('Agreed in Group A: 3 of 4 (75%)')).toBeVisible();
		await expect.element(page.getByText('3/4')).toBeInTheDocument();
		// Switching the display does not close the card.
		await expect.element(page.getByRole('button', { name: 'Hide group agreement' })).toBeVisible();

		await toggle.click();
		await expect.element(page.getByText('75% of Group A agreed with this statement')).toBeVisible();
	});
});
