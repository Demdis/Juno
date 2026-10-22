import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { ComponentProps } from 'svelte';
import * as m from '$lib/paraglide/messages';
import ExploratoryAnalysisRun from './ExploratoryAnalysisRun.svelte';

vi.mock('$app/state', () => ({
	page: { url: new URL('https://local.test/report/runs/run-a'), state: {} }
}));
vi.mock('$app/navigation', () => ({ goto: vi.fn(), invalidateAll: vi.fn(), pushState: vi.fn() }));
vi.mock('$app/forms', () => ({
	enhance: () => ({ destroy() {} }),
	applyAction: vi.fn()
}));
vi.mock('../runs/[runId]/run.remote', () => ({
	getExploratoryAnalysisRunState: () => ({ current: null, refresh: vi.fn() })
}));
// Isolate the tab owner, retaining the real aggregate output component.
vi.mock('$lib/components/public-report', () => ({
	DownloadReportBundle: () => {},
	ReportClusterAnalysis: () => {},
	ReportStatementsTable: () => {}
}));
vi.mock('$lib/components/report-configuration/save-analysis-report-dialog.svelte', () => ({
	default: () => {}
}));

const summary = {
	participantCount: 4,
	participantsClustered: 4,
	voteCount: 8,
	statementCount: 2,
	clusterCount: 2
};
const data = {
	organization: { slug: 'demo' },
	conversation: {
		slug: 'discussion',
		title: 'Discussion',
		defaultLanguage: 'en',
		additionalLanguages: []
	},
	canEdit: false,
	configurationOptions: null,
	bundleConfiguration: null,
	workspace: null,
	run: {
		id: 'run-a',
		status: 'completed',
		errorCode: null,
		requestedAt: '2026-10-17T10:00:00.000Z',
		completedAt: '2026-10-17T10:01:00.000Z',
		targetInputVersion: 1,
		targetVoteVersion: 8,
		selectedSourceCount: 1,
		statementWeightCount: 0,
		cardAnswerFilterCount: 1,
		configuration: null
	},
	report: { summary, statements: [] },
	canonicalReport: { summary: { ...summary, participantCount: 100 }, statements: [] },
	cardOutputs: {
		status: 'available',
		resultId: 'filtered-result',
		unavailableCardIds: [],
		outputs: [
			{
				schemaVersion: 1,
				card: {
					id: 'filtered-card',
					number: 1,
					kind: 'single-select',
					prompt: 'Filtered cohort only?',
					choices: [{ value: 'yes', label: 'Yes' }]
				},
				participantCount: 4,
				submittedCount: 2,
				answeredCount: 2,
				otherCount: 0,
				buckets: [{ value: 'yes', count: 2 }],
				rating: null
			}
		]
	}
} as unknown as ComponentProps<typeof ExploratoryAnalysisRun>['data'];

describe('analysis run cohort isolation', () => {
	it('unmounts filtered run card outputs on canonical selection and restores them on return', async () => {
		await render(ExploratoryAnalysisRun, { data, form: null });
		await expect.element(page.getByRole('region', { name: 'Selected card results' })).toBeVisible();
		await expect.element(page.getByText('2 / 4 · 50%', { exact: true })).toBeVisible();
		await page
			.getByRole('button', { name: m.conversation_admin_explore_canonical_tab(), exact: true })
			.click();
		await expect
			.poll(() => document.querySelector('section[aria-label="Selected card results"]'))
			.toBeNull();
		expect(document.body.textContent).not.toContain('Filtered cohort only?');
		await page
			.getByRole('button', { name: m.conversation_admin_explore_result_tab(), exact: true })
			.click();
		await expect.element(page.getByRole('region', { name: 'Selected card results' })).toBeVisible();
		await expect.element(page.getByText('2 / 4 · 50%', { exact: true })).toBeVisible();
	});
});
