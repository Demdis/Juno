import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as m from '$lib/paraglide/messages';
import { ConversationReportPresentationError } from '$lib/server/conversation-report-presentation';
import { ConversationReportError } from '$lib/server/repositories/conversation-reports';
import { getReportOutputOptions, saveAnalysisAsReport } from './reports.remote';

const mocks = vi.hoisted(() => ({ context: vi.fn(), event: {} }));
vi.mock('$app/server', () => ({
	getRequestEvent: () => mocks.event,
	query: (_schema: unknown, handler: object) => Object.assign(handler, { __: { type: 'query' } }),
	command: (_schema: unknown, handler: object) =>
		Object.assign(handler, { __: { type: 'command' } })
}));
vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: mocks.context
}));
const repository = {
	findOrganizationBySlug: vi.fn(),
	findConversationBySlug: vi.fn(),
	listReportFilterFlowCards: vi.fn()
};
const reports = { createReportFromExploratoryRun: vi.fn() };
const locator = { organizationSlug: 'demo', conversationSlug: 'topic' };
const request = {
	...locator,
	runId: 'run',
	name: 'Authored name',
	visibility: 'public' as const,
	outputCardIds: []
};
beforeEach(() => {
	vi.resetAllMocks();
	mocks.context.mockReturnValue({ repository, reports });
	repository.findOrganizationBySlug.mockResolvedValue({ id: 'trusted-org', slug: 'demo' });
	repository.findConversationBySlug.mockResolvedValue({
		id: 'trusted-conversation',
		slug: 'topic'
	});
});

describe('report remote presentation messages', () => {
	it('localizes lookup errors without changing their status or lookup boundary', async () => {
		repository.findOrganizationBySlug.mockResolvedValue(null);
		await expect(getReportOutputOptions(locator)).rejects.toMatchObject({
			status: 404,
			body: { message: m.organization_admin_organization_not_found() }
		});
		expect(repository.findConversationBySlug).not.toHaveBeenCalled();
	});
	it.each([
		['name-too-long', () => m.conversation_analysis_workspace_name_error()],
		['output-cards-invalid', () => m.conversation_analysis_workspace_output_error()]
	] as const)(
		'presents %s using translated copy rather than an internal code',
		async (code, message) => {
			reports.createReportFromExploratoryRun.mockRejectedValue(
				new ConversationReportPresentationError(code)
			);
			await expect(saveAnalysisAsReport(request)).rejects.toMatchObject({
				status: 400,
				body: { message: message() }
			});
			expect(reports.createReportFromExploratoryRun).toHaveBeenCalledWith({
				organizationId: 'trusted-org',
				conversationId: 'trusted-conversation',
				runId: 'run',
				name: 'Authored name',
				visibility: 'public',
				outputCardIds: []
			});
		}
	);
	it('uses safe generic copy for repository errors and retains their status', async () => {
		reports.createReportFromExploratoryRun.mockRejectedValue(
			new ConversationReportError(404, 'not-found')
		);
		await expect(saveAnalysisAsReport(request)).rejects.toMatchObject({
			status: 404,
			body: { message: m.conversation_analysis_workspace_save_error() }
		});
	});
	it('does not turn unexpected authorization or infrastructure failures into successful responses', async () => {
		const failure = new Error('permission denied');
		reports.createReportFromExploratoryRun.mockRejectedValue(failure);
		await expect(saveAnalysisAsReport(request)).rejects.toBe(failure);
	});
});
