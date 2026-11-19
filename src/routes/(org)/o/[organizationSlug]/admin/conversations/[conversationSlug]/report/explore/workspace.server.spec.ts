import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load, actions } from './+page.server';

const context = vi.hoisted(() => ({
	repository: {
		findOrganizationBySlug: vi.fn(),
		findConversationBySlug: vi.fn(),
		listStatements: vi.fn(),
		listReportFilterFlowCards: vi.fn(),
		listReportFilterChannels: vi.fn()
	},
	sources: { list: vi.fn() },
	exploratoryAnalyses: { listRuns: vi.fn(), requestRun: vi.fn() }
}));
vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: () => context
}));

const event = (query = '') => ({
	url: new URL(`https://local.test/o/demo/admin/conversations/topic/report/explore${query}`),
	params: { organizationSlug: 'demo', conversationSlug: 'topic' },
	setHeaders: vi.fn(),
	parent: async () => ({ conversationPermissions: { canEditReport: true } })
});

beforeEach(() => {
	vi.resetAllMocks();
	context.repository.findOrganizationBySlug.mockResolvedValue({ id: 'org-a', slug: 'demo' });
	context.repository.findConversationBySlug.mockResolvedValue({
		id: 'conversation-a',
		slug: 'topic'
	});
	context.repository.listStatements.mockResolvedValue([
		{ id: 'statement-a', status: 'published', number: 1, body: 'Opinion' }
	]);
	context.repository.listReportFilterFlowCards.mockResolvedValue([
		{
			id: 'card-a',
			kind: 'single-select',
			number: 1,
			status: 'active',
			title: 'Travel',
			values: [{ value: 'bike', label: 'Bike' }],
			allowsOther: false,
			otherLabel: null
		}
	]);
	context.repository.listReportFilterChannels.mockResolvedValue([
		{ channel: 'live demo', sourceIds: ['source-a'] }
	]);
	context.sources.list.mockResolvedValue([{ id: 'source-a', name: 'Partner', status: 'active' }]);
	context.exploratoryAnalyses.listRuns.mockResolvedValue([]);
});

describe('authorized workspace SSR', () => {
	it('restores combined inputs and presentation without starting work', async () => {
		const result = await load(
			event(
				'?sourceId=source-a&channel=live+demo&weight:statement-a=3&cardAnswer:card-a=bike&outputCardId=card-a'
			) as never
		);
		expect(result).toMatchObject({
			workspace: {
				configuration: {
					sourceIds: ['source-a'],
					channels: ['live demo'],
					statementWeights: [{ statementId: 'statement-a', weight: 3 }],
					cardAnswerFilters: [{ flowCardId: 'card-a', values: ['bike'] }]
				},
				outputCardIds: ['card-a']
			}
		});
		expect(context.exploratoryAnalyses.requestRun).not.toHaveBeenCalled();
	});
	it.each([
		'?weight:statement-a=NaN',
		'?weight:another-conversation=2',
		'?cardAnswer:another-conversation=bike',
		'?outputCardId=another-conversation',
		'?channel=unrecorded'
	])('rejects malformed or cross-conversation URL input: %s', async (query) => {
		await expect(load(event(query) as never)).rejects.toMatchObject({ status: 400 });
	});
	it('does not use copied URL state to bypass repository authorization', async () => {
		context.exploratoryAnalyses.listRuns.mockRejectedValue(new Error('denied'));
		await expect(load(event('?sourceId=source-a') as never)).rejects.toThrow('denied');
		expect(context.exploratoryAnalyses.requestRun).not.toHaveBeenCalled();
	});
	it('validates output IDs separately before requesting a run', async () => {
		const form = new FormData();
		form.append('outputCardId', 'another-conversation');
		const result = await actions.run!({
			...event(),
			request: { formData: async () => form }
		} as never);
		expect(result).toMatchObject({ status: 400, data: { code: 'configuration-invalid' } });
		expect(context.exploratoryAnalyses.requestRun).not.toHaveBeenCalled();
	});
});
