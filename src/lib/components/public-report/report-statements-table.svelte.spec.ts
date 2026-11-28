import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { PublicReportStatementResult } from '$lib/public-report/contracts';
import ReportStatementsTable from './report-statements-table.svelte';

const statements: PublicReportStatementResult[] = [
	{
		statementId: 's1',
		text: 'Public transport should be free.',
		originalLanguage: 'en',
		translations: [],
		statementNumber: 7,
		consensusRank: 1,
		overall: { agree: 8, disagree: 0, skip: 2 },
		groups: [{ clusterId: 'cluster-a', label: 'Group A', agree: 3, disagree: 1, skip: 0 }]
	},
	{
		statementId: 's2',
		text: 'Cycle lanes should be wider.',
		originalLanguage: 'en',
		translations: [],
		statementNumber: 8,
		consensusRank: 2,
		overall: { agree: 1, disagree: 3, skip: 0 },
		groups: [{ clusterId: 'cluster-a', label: 'Group A', agree: 1, disagree: 1, skip: 0 }]
	}
];

const row = (number: 7 | 8) =>
	page.getByRole('listitem').filter({ hasText: number === 7 ? 'Public transport' : 'Cycle lanes' });

describe('ReportStatementsTable', () => {
	it('flips one statement, overall and groups, between percentages and vote counts', async () => {
		await render(ReportStatementsTable, { statements, language: 'en', showGroupsInitially: true });

		const toggles = page.getByRole('button', { name: 'Show vote counts' });
		await expect.element(toggles.nth(0)).toHaveAttribute('aria-pressed', 'false');
		await expect.element(toggles.nth(1)).toHaveAttribute('aria-pressed', 'false');
		await expect.element(row(7).getByText('80% agree')).toBeVisible();
		await expect.element(row(7).getByText('75% agree')).toBeVisible();
		await expect.element(row(8).getByText('25% agree')).toBeVisible();

		await row(7).getByRole('button', { name: 'Show vote counts' }).click();

		await expect
			.element(row(7).getByRole('button', { name: 'Show vote counts' }))
			.toHaveAttribute('aria-pressed', 'true');
		await expect.element(row(7).getByText('8 agree (80%)')).toBeVisible();
		await expect.element(row(7).getByText('10 votes')).toBeVisible();
		await expect.element(row(7).getByText('3 agree (75%)')).toBeVisible();
		await expect.element(row(7).getByText('4 votes')).toBeVisible();
		await expect.element(row(7).getByText('80% agree', { exact: true })).not.toBeInTheDocument();

		// The other statement keeps its own display.
		await expect
			.element(row(8).getByRole('button', { name: 'Show vote counts' }))
			.toHaveAttribute('aria-pressed', 'false');
		await expect.element(row(8).getByText('25% agree')).toBeVisible();
		await expect.element(row(8).getByText('1 agree (25%)')).not.toBeInTheDocument();

		await row(7).getByRole('button', { name: 'Show vote counts' }).click();
		await expect.element(row(7).getByText('80% agree')).toBeVisible();
		await expect.element(row(7).getByText('75% agree')).toBeVisible();
		await expect.element(row(7).getByText('10 votes')).not.toBeInTheDocument();
	});

	it('starts every statement with vote counts when requested', async () => {
		await render(ReportStatementsTable, { statements, language: 'en', showVoteCounts: true });

		const toggles = page.getByRole('button', { name: 'Show vote counts' });
		await expect.element(toggles.nth(0)).toHaveAttribute('aria-pressed', 'true');
		await expect.element(toggles.nth(1)).toHaveAttribute('aria-pressed', 'true');
		await expect.element(row(7).getByText('8 agree (80%)')).toBeVisible();
		await expect.element(row(7).getByText('0 disagree (0%)')).toBeVisible();
		await expect.element(row(7).getByText('2 skipped (20%)')).toBeVisible();
		await expect.element(row(7).getByText('10 votes')).toBeVisible();

		await row(8).getByRole('button', { name: 'Show vote counts' }).click();
		await expect.element(row(8).getByText('25% agree')).toBeVisible();
		await expect.element(row(7).getByText('8 agree (80%)')).toBeVisible();
	});
});
