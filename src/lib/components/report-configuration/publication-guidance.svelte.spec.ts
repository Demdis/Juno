import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import SaveAnalysisReportDialog from './save-analysis-report-dialog.svelte';
import Reports from '../../../routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/+page.svelte';
import type { PageProps } from '../../../routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/$types';
import {
	getReportOutputOptions,
	saveAnalysisAsReport
} from '../../../routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/reports.remote';

vi.mock('$app/navigation', () => ({ invalidateAll: vi.fn().mockResolvedValue(undefined) }));
vi.mock('$app/forms', () => ({ enhance: () => ({ destroy() {} }) }));
vi.mock('$app/state', () => ({ page: { url: new URL('https://local.test/reports') } }));
vi.mock(
	'../../../routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/reports.remote',
	() => ({
		getReportOutputOptions: vi.fn(),
		saveAnalysisAsReport: vi.fn()
	})
);

async function expectGuidance() {
	const dialog = page.getByRole('dialog');
	await expect
		.element(dialog)
		.toHaveTextContent(
			'Selected available card distributions appear to report viewers without regenerating the analysis.'
		);
	await expect
		.element(dialog)
		.toHaveTextContent('For a public report, anyone with the link can see them.');
	await expect
		.element(dialog)
		.toHaveTextContent(
			'Missing frozen projections remain unavailable; live answers are not substituted.'
		);
	expect(document.body.textContent).not.toContain('eligibility only');
	expect(document.body.textContent).not.toContain('distributions are not displayed yet');
}

beforeEach(() => {
	vi.mocked(getReportOutputOptions).mockResolvedValue([
		{ id: 'card-a', number: 1, title: 'Travel' }
	]);
	vi.mocked(saveAnalysisAsReport).mockResolvedValue({
		id: 'report',
		locator: 'locator',
		path: '/saved-report'
	});
	vi.mocked(saveAnalysisAsReport).mockClear();
});

describe('report distribution publication guidance', () => {
	it('explains exposure before public save and requires explicit card selection', async () => {
		await render(SaveAnalysisReportDialog, {
			organizationSlug: 'demo',
			conversationSlug: 'topic',
			runId: 'run'
		});
		await page.getByRole('button', { name: 'Save Analysis as Report' }).click();
		await expectGuidance();
		await expect
			.element(page.getByRole('combobox', { name: 'Visibility', exact: true }))
			.toHaveValue('private');
		await page.getByRole('combobox', { name: 'Visibility', exact: true }).selectOptions('public');
		await expect.element(page.getByRole('checkbox', { name: 'Travel' })).not.toBeChecked();
		await page.getByRole('checkbox', { name: 'Travel' }).click();
		await page.getByRole('button', { name: 'Save report', exact: true }).click();
		await expect
			.poll(() => vi.mocked(saveAnalysisAsReport).mock.calls[0]?.[0])
			.toEqual({
				organizationSlug: 'demo',
				conversationSlug: 'topic',
				runId: 'run',
				name: '',
				visibility: 'public',
				outputCardIds: ['card-a']
			});
	});
	it('keeps distributions excluded when saved without selecting cards', async () => {
		await render(SaveAnalysisReportDialog, {
			organizationSlug: 'demo',
			conversationSlug: 'topic',
			runId: 'run'
		});
		await page.getByRole('button', { name: 'Save Analysis as Report' }).click();
		await expectGuidance();
		await page.getByRole('button', { name: 'Save report', exact: true }).click();
		await expect
			.poll(() => vi.mocked(saveAnalysisAsReport).mock.calls[0]?.[0])
			.toMatchObject({ visibility: 'private', outputCardIds: [] });
	});
	it('warns editors of immediate presentation exposure and retains explicit opt-in', async () => {
		await render(Reports, {
			data: {
				organization: { slug: 'demo' },
				conversation: { slug: 'topic' },
				conversationPermissions: { canEditReport: true },
				outputCards: [{ id: 'card-a', number: 1, title: 'Travel' }],
				reports: [
					{
						id: 'report',
						locator: 'locator',
						name: 'Saved report',
						visibility: 'public',
						createdAt: '2026-01-01T00:00:00Z',
						updatedAt: '2026-01-01T00:00:00Z',
						renderMode: 'canonical',
						configurationRevision: 1,
						selectedSourceCount: 0,
						statementWeightCount: 0,
						outputCardIds: []
					}
				]
			},
			form: null
		} as unknown as PageProps);
		await page.getByRole('button', { name: 'Edit', exact: true }).click();
		await expectGuidance();
		await expect.element(page.getByRole('checkbox', { name: 'Travel' })).not.toBeChecked();
		await page.getByRole('checkbox', { name: 'Travel' }).click();
		const form = document.querySelector('form[action="?/edit"]') as HTMLFormElement;
		expect(new FormData(form).getAll('outputCardIds')).toEqual(['card-a']);
		expect(new FormData(form).get('visibility')).toBe('public');
	});
});
