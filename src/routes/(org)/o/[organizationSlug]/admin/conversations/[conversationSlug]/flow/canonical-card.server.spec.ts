import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	createRequestOrganizationsContext,
	createRequestOrganizationsRepository
} from '$lib/server/repositories/request-organizations';
import { load as detail, actions } from './[flowCardId]/+page.server';
import { load as inventory } from './+page.server';
import { load as legacyInventory } from '../answers/+page.server';
import { load as legacyDetail } from '../answers/[flowCardId]/+page.server';

vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: vi.fn(),
	createRequestOrganizationsRepository: vi.fn()
}));
const date = new Date('2026-10-17T00:00:00Z');
const card = {
	id: 'card',
	number: 1,
	kind: 'rating',
	status: 'active',
	config: { prompt: 'Rate it' },
	position: 2,
	hasAnswers: true,
	createdAt: date,
	updatedAt: date
};
const summary = { responseCount: 1 };
const repository = {
	findConversationFlowCardById: vi.fn(),
	listConversationFlowCards: vi.fn(),
	listConversationFlowCardAnswers: vi.fn(),
	listConversationFlowCardAnswerSummaries: vi.fn(),
	requireConversationPermission: vi.fn(),
	findOrganizationBySlug: vi.fn(),
	findConversationBySlug: vi.fn(),
	updateConversationFlowCard: vi.fn()
};
const authorization = { hasConversationPermission: vi.fn() };
const event = () =>
	({
		parent: async () => ({
			organization: { id: 'org', slug: 'acme' },
			conversation: { id: 'conversation', slug: 'public-life' }
		}),
		params: { flowCardId: 'card', organizationSlug: 'acme', conversationSlug: 'public-life' },
		url: new URL('https://juno.test/o/acme/admin/conversations/public-life/flow/card'),
		request: new Request('https://juno.test', { method: 'POST', body: new FormData() })
	}) as never;
beforeEach(() => {
	vi.resetAllMocks();
	vi.mocked(createRequestOrganizationsContext).mockReturnValue({
		repository,
		authorization
	} as never);
	vi.mocked(createRequestOrganizationsRepository).mockReturnValue(repository as never);
	repository.findConversationFlowCardById.mockResolvedValue(card);
	repository.listConversationFlowCards.mockResolvedValue([card]);
	repository.listConversationFlowCardAnswers.mockResolvedValue({
		status: 'found',
		card,
		answers: [
			{
				id: 'answer',
				answeredAt: date,
				respondent: { name: 'Private name', email: 'private@example.test' }
			}
		]
	});
	repository.listConversationFlowCardAnswerSummaries.mockResolvedValue({
		participantCount: 3,
		cards: [{ ...card, summary }]
	});
	repository.findOrganizationBySlug.mockResolvedValue({ id: 'org' });
	repository.findConversationBySlug.mockResolvedValue({ id: 'conversation' });
});
describe('canonical special-card permissions and continuity', () => {
	it('does not request or return response data for flow-only readers', async () => {
		authorization.hasConversationPermission.mockResolvedValue(false);
		const result = await detail(event());
		expect(result).toMatchObject({ summary: null, answers: null, canManageFlow: false });
		expect(repository.listConversationFlowCardAnswers).not.toHaveBeenCalled();
		expect(repository.listConversationFlowCardAnswerSummaries).not.toHaveBeenCalled();
		expect(JSON.stringify(result)).not.toContain('private@example.test');
	});
	it('returns canonical results and preserves historical detail without management', async () => {
		authorization.hasConversationPermission.mockImplementation(
			async (_org, _conversation, permission) => !!permission.participantData
		);
		repository.findConversationFlowCardById.mockResolvedValue({ ...card, status: 'archived' });
		const result = await detail(event());
		expect(result).toMatchObject({
			flowCard: { status: 'archived' },
			summary,
			participantCount: 3,
			canManageFlow: false
		});
		expect(repository.listConversationFlowCardAnswers).toHaveBeenCalledWith(
			'org',
			'conversation',
			'card'
		);
	});
	it('retains archived inventory destinations for authorized result readers', async () => {
		authorization.hasConversationPermission.mockResolvedValue(true);
		repository.listConversationFlowCardAnswerSummaries.mockResolvedValue({
			participantCount: 3,
			cards: [{ ...card, status: 'archived', summary }]
		});
		expect(await inventory(event())).toMatchObject({
			historicalCards: [{ id: 'card', status: 'archived' }]
		});
	});
	it('checks management on direct edit submission before parsing or mutation', async () => {
		repository.requireConversationPermission.mockRejectedValue(new Error('denied'));
		await expect(actions.default!(event())).rejects.toThrow('denied');
		expect(repository.requireConversationPermission).toHaveBeenCalledWith('org', 'conversation', {
			flow: ['manage']
		});
		expect(repository.updateConversationFlowCard).not.toHaveBeenCalled();
	});
	it.each([legacyInventory, legacyDetail])(
		'authorizes legacy links before redirect',
		async (load) => {
			repository.requireConversationPermission.mockRejectedValue(new Error('denied'));
			await expect(load(event())).rejects.toThrow('denied');
			expect(repository.requireConversationPermission).toHaveBeenCalledWith('org', 'conversation', {
				participantData: ['read']
			});
		}
	);
	it.each([
		[legacyInventory, '/flow'],
		[legacyDetail, '/flow/card']
	] as const)(
		'redirects authorized legacy links to canonical destinations',
		async (load, suffix) => {
			await expect(load(event())).rejects.toMatchObject({
				status: 303,
				location: '/o/acme/admin/conversations/public-life' + suffix
			});
		}
	);
	it('keeps missing cards as 404', async () => {
		repository.findConversationFlowCardById.mockResolvedValue(null);
		await expect(detail(event())).rejects.toMatchObject({ status: 404 });
		expect(repository.listConversationFlowCardAnswers).not.toHaveBeenCalled();
	});
});
