import { describe, expect, it, vi } from 'vitest';

const repositories = vi.hoisted(() => ({
	listPendingStatements: vi.fn(),
	listStatements: vi.fn(),
	listConversationActivity: vi.fn(),
	listConversationSourceSummary: vi.fn(),
	listSources: vi.fn()
}));
vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsRepository: () => repositories,
	createRequestOrganizationsContext: () => ({ sources: { list: repositories.listSources } })
}));
vi.mock('$lib/server/repositories/organizations', () => ({
	isConversationLifecycleStatus: vi.fn()
}));
vi.mock('$lib/server/conversation-live', () => ({ conversationLiveTopics: vi.fn() }));
vi.mock('$lib/conversation-activity-timeline', () => ({ createActivityTimeline: () => [] }));
import { load } from './+page.server';

describe('conversation overview data budget', () => {
	it.each([true, false])(
		'loads only the interactive moderation queue (canModerate=%s)',
		async (canModerate) => {
			vi.clearAllMocks();
			repositories.listPendingStatements.mockResolvedValue([
				{
					id: 'pending',
					createdAt: new Date('2026-01-01'),
					moderation: null
				}
			]);
			repositories.listConversationActivity.mockResolvedValue({ clusteringPublished: false });
			repositories.listConversationSourceSummary.mockResolvedValue([]);
			repositories.listSources.mockResolvedValue([]);
			const event = {
				parent: async () => ({
					organization: { id: 'trusted-organization' },
					conversation: { id: 'trusted-conversation', createdAt: '2026-01-01' },
					conversationPermissions: { canModerate, canReadStatements: true },
					permissions: { canReadSources: false }
				})
			} as unknown as Parameters<typeof load>[0];
			const result = await load(event);
			expect(repositories.listStatements).not.toHaveBeenCalled();
			expect(repositories.listSources).not.toHaveBeenCalled();
			expect(repositories.listConversationSourceSummary).not.toHaveBeenCalled();
			expect(result).not.toHaveProperty('pendingStatementList');
			if (canModerate) {
				expect(repositories.listPendingStatements).toHaveBeenCalledWith(
					'trusted-organization',
					'trusted-conversation'
				);
				expect(result).toHaveProperty('pendingStatements', [
					{ id: 'pending', createdAt: '2026-01-01T00:00:00.000Z', moderation: null }
				]);
			} else {
				expect(repositories.listPendingStatements).not.toHaveBeenCalled();
				expect(result).toHaveProperty('pendingStatements', []);
			}
		}
	);
});
