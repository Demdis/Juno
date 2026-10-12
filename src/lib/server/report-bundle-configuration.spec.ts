import { describe, expect, it, vi } from 'vitest';
import { loadSavedReportBundleConfiguration } from './report-bundle-configuration';

const context = (permissions: { reportEdit: boolean; sourceRead: boolean }) => ({
	authorization: {
		hasConversationPermission: vi.fn(async () => permissions.reportEdit),
		has: vi.fn(async () => permissions.sourceRead)
	},
	reports: {
		getReport: vi.fn(async () => ({
			configuration: { sourceIds: ['source-1'] },
			configurationSchemaVersion: 1,
			configurationRevision: 3
		}))
	},
	sources: { list: vi.fn(async () => [{ id: 'source-1', name: 'Newsletter' }]) },
	repository: {
		listStatements: vi.fn(async () => []),
		listReportFilterFlowCards: vi.fn(async () => [])
	}
});

type Context = Parameters<typeof loadSavedReportBundleConfiguration>[0];

describe('saved report bundle configuration', () => {
	it('returns nothing and reads nothing without report:edit', async () => {
		const viewer = context({ reportEdit: false, sourceRead: true });
		await expect(
			loadSavedReportBundleConfiguration(viewer as unknown as Context, 'org', 'conversation', 'r')
		).resolves.toBeNull();
		expect(viewer.authorization.hasConversationPermission).toHaveBeenCalledWith(
			'org',
			'conversation',
			{ report: ['edit'] }
		);
		expect(viewer.reports.getReport).not.toHaveBeenCalled();
		expect(viewer.sources.list).not.toHaveBeenCalled();
	});

	it('resolves configuration labels for report editors', async () => {
		const editor = context({ reportEdit: true, sourceRead: true });
		const configuration = await loadSavedReportBundleConfiguration(
			editor as unknown as Context,
			'org',
			'conversation',
			'r'
		);
		expect(configuration).toMatchObject({
			revision: 3,
			configuration: { sourceIds: ['source-1'] },
			described: { sources: [{ id: 'source-1', name: 'Newsletter' }] }
		});
	});

	it('keeps source IDs unlabeled when the editor cannot read sources', async () => {
		const editor = context({ reportEdit: true, sourceRead: false });
		const configuration = await loadSavedReportBundleConfiguration(
			editor as unknown as Context,
			'org',
			'conversation',
			'r'
		);
		expect(editor.sources.list).not.toHaveBeenCalled();
		expect(configuration?.described.sources).toEqual([{ id: 'source-1', name: null }]);
	});
});
