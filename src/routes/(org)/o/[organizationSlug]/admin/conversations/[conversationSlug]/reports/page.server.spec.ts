import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import { load, actions } from './+page.server';
import { ConversationReportError } from '$lib/server/repositories/conversation-reports';

const mocks = vi.hoisted(() => ({ context: vi.fn() }));
vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: mocks.context
}));
const repository = {
	findOrganizationBySlug: vi.fn(),
	findConversationBySlug: vi.fn(),
	listReportFilterFlowCards: vi.fn()
};
const reports = { listReports: vi.fn(), updateReportPresentation: vi.fn(), deleteReport: vi.fn() };
const record = {
	id: 'report',
	locator: 'stable-locator',
	name: null,
	internalNote: 'Legacy private text',
	visibility: 'private',
	outputCardIds: [],
	configuration: { sourceIds: ['private-cohort'] },
	configurationRevision: 7,
	renderMode: 'custom',
	isRefreshing: true,
	lastSuccessfulAt: null,
	lastErrorCode: null,
	createdAt: new Date('2026-01-01'),
	updatedAt: new Date('2026-01-02'),
	createdByUserId: 'private-actor'
};
const event = (form = new FormData()) =>
	({
		params: { organizationSlug: 'route-org', conversationSlug: 'route-conversation' },
		parent: async () => ({ conversationPermissions: { canEditReport: false } }),
		request: new Request('https://example.test/reports', { method: 'POST', body: form })
	}) as unknown as RequestEvent;
beforeEach(() => {
	vi.resetAllMocks();
	mocks.context.mockReturnValue({ repository, reports });
	repository.findOrganizationBySlug.mockResolvedValue({ id: 'trusted-org' });
	repository.findConversationBySlug.mockResolvedValue({ id: 'trusted-conversation' });
	reports.listReports.mockResolvedValue([record]);
});
describe('compact reports route', () => {
	it('omits legacy notes, input configuration and actors from page serialization', async () => {
		const result = await load(event() as never);
		expect(reports.listReports).toHaveBeenCalledWith('trusted-org', 'trusted-conversation');
		expect(result).toMatchObject({
			reports: [{ name: null, locator: 'stable-locator', configurationRevision: 7 }]
		});
		expect(JSON.stringify(result)).not.toContain('Legacy private text');
		expect(JSON.stringify(result)).not.toContain('private-cohort');
		expect(JSON.stringify(result)).not.toContain('private-actor');
		expect(repository.listReportFilterFlowCards).not.toHaveBeenCalled();
	});
	it('resolves trusted tenant/conversation IDs and ignores browser actor/configuration fields', async () => {
		const form = new FormData();
		for (const [key, value] of Object.entries({
			organizationId: 'attacker-org',
			actorId: 'attacker-actor',
			configuration: '{"sourceIds":["attacker"]}',
			reportId: 'report',
			name: 'Renamed',
			visibility: 'public',
			expectedUpdatedAt: record.updatedAt.toISOString()
		}))
			form.set(key, value);
		form.append('outputCardIds', 'chosen-card');
		expect(await actions.edit(event(form) as never)).toEqual({ updated: true });
		expect(reports.updateReportPresentation).toHaveBeenCalledWith({
			organizationId: 'trusted-org',
			conversationId: 'trusted-conversation',
			reportId: 'report',
			name: 'Renamed',
			visibility: 'public',
			outputCardIds: ['chosen-card'],
			expectedUpdatedAt: record.updatedAt
		});
	});
	it('returns stale failure instead of replacing a stable link or retrying a write', async () => {
		const form = new FormData();
		form.set('visibility', 'private');
		form.set('reportId', 'report');
		reports.updateReportPresentation.mockRejectedValue(new ConversationReportError(409, 'stale'));
		const result = await actions.edit(event(form) as never);
		expect(result).toMatchObject({ status: 409, data: { reportId: 'report', code: 'stale' } });
		expect(reports.updateReportPresentation).toHaveBeenCalledTimes(1);
	});
	it('does not treat parent UI permissions as authority to mutate', async () => {
		const form = new FormData();
		form.set('reportId', 'report');
		reports.deleteReport.mockRejectedValue(new Error('permission denied'));
		await expect(actions.delete(event(form) as never)).rejects.toThrow('permission denied');
	});
});
