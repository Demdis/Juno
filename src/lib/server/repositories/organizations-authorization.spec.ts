import type { ControlDb } from '$lib/server/db/control/client';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { describe, expect, it, vi } from 'vitest';
import { createOrganizationsRepository } from './organizations';

const createDeniedRepository = () => {
	const denied = new Error('denied');
	const requirePermission = vi.fn().mockRejectedValue(denied);
	const requireConversationPermission = vi.fn().mockRejectedValue(denied);
	const authorization = {
		user: { id: 'user-1' },
		has: vi.fn().mockResolvedValue(false),
		require: requirePermission,
		hasConversationPermission: vi.fn().mockResolvedValue(false),
		requireConversationPermission,
		listGrantedConversationIds: vi.fn().mockResolvedValue([]),
		updateMemberRole: vi.fn(),
		updateOrganization: vi.fn()
	} as unknown as OrganizationAuthorization;
	return {
		denied,
		requirePermission,
		requireConversationPermission,
		repository: createOrganizationsRepository({} as ControlDb, {} as OrganizationDb, authorization)
	};
};

describe('organization repository authorization boundary', () => {
	it('denies reads before touching a database', async () => {
		const { denied, repository, requirePermission } = createDeniedRepository();

		await expect(repository.listConversations('org-1')).rejects.toBe(denied);
		expect(requirePermission).toHaveBeenCalledWith('org-1', {
			conversation: ['participate']
		});
	});

	it('denies mutations before deriving an actor or touching a database', async () => {
		const { denied, repository, requireConversationPermission } = createDeniedRepository();

		await expect(
			repository.moderateStatement({
				organizationId: 'org-1',
				conversationId: 'conversation-1',
				statementId: 'statement-1',
				decision: 'published',
				rejectionType: null,
				rejectionComment: null
			})
		).rejects.toBe(denied);
		expect(requireConversationPermission).toHaveBeenCalledWith('org-1', 'conversation-1', {
			statement: ['moderate']
		});
	});

	it('protects lifecycle changes with conversation publishing permission', async () => {
		const { denied, repository, requireConversationPermission } = createDeniedRepository();

		await expect(
			repository.transitionConversationStatus({
				organizationId: 'org-1',
				conversationId: 'conversation-1',
				status: 'open',
				expectedStatus: 'draft',
				expectedUpdatedAt: new Date(0)
			})
		).rejects.toBe(denied);
		expect(requireConversationPermission).toHaveBeenCalledWith('org-1', 'conversation-1', {
			conversation: ['publish']
		});
	});

	it('protects translation edits with statement moderation permission', async () => {
		const { denied, repository, requireConversationPermission } = createDeniedRepository();

		await expect(
			repository.saveStatementTranslation({
				organizationId: 'org-1',
				conversationId: 'conversation-1',
				statementId: 'statement-1',
				language: 'cs',
				body: 'Překlad'
			})
		).rejects.toBe(denied);
		await expect(
			repository.deleteStatementTranslation({
				organizationId: 'org-1',
				conversationId: 'conversation-1',
				statementId: 'statement-1',
				language: 'cs'
			})
		).rejects.toBe(denied);
		expect(requireConversationPermission).toHaveBeenNthCalledWith(1, 'org-1', 'conversation-1', {
			statement: ['moderate']
		});
		expect(requireConversationPermission).toHaveBeenNthCalledWith(2, 'org-1', 'conversation-1', {
			statement: ['moderate']
		});
	});

	it('protects flow-card edits, ordering, and removal inside the repository', async () => {
		const { denied, repository, requireConversationPermission } = createDeniedRepository();
		const expectedUpdatedAt = new Date(0);

		await expect(
			repository.updateConversationFlowCard({
				organizationId: 'org-1',
				conversationId: 'conversation-1',
				flowCardId: 'card-1',
				expectedUpdatedAt,
				kind: 'email',
				position: 0,
				config: { prompt: 'Email?', required: false }
			})
		).rejects.toBe(denied);
		await expect(
			repository.replaceConversationFlowCard({
				organizationId: 'org-1',
				conversationId: 'conversation-1',
				flowCardId: 'card-1',
				expectedUpdatedAt,
				kind: 'email',
				position: 0,
				config: { prompt: 'Email?', required: false }
			})
		).rejects.toBe(denied);
		await expect(
			repository.reorderConversationFlowCard({
				organizationId: 'org-1',
				conversationId: 'conversation-1',
				flowCardId: 'card-1',
				expectedUpdatedAt,
				direction: 'down'
			})
		).rejects.toBe(denied);
		await expect(
			repository.archiveConversationFlowCard({
				organizationId: 'org-1',
				conversationId: 'conversation-1',
				flowCardId: 'card-1',
				expectedUpdatedAt
			})
		).rejects.toBe(denied);
		expect(requireConversationPermission).toHaveBeenCalledTimes(4);
		for (const call of requireConversationPermission.mock.calls) {
			expect(call).toEqual(['org-1', 'conversation-1', { flow: ['manage'] }]);
		}
	});

	it('protects special-card answer reads with participant data permission', async () => {
		const { denied, repository, requireConversationPermission } = createDeniedRepository();

		await expect(
			repository.listConversationFlowCardAnswerSummaries('org-1', 'conversation-1')
		).rejects.toBe(denied);
		await expect(
			repository.listConversationFlowCardAnswers('org-1', 'conversation-1', 'card-1')
		).rejects.toBe(denied);
		expect(requireConversationPermission).toHaveBeenCalledTimes(2);
		for (const call of requireConversationPermission.mock.calls) {
			expect(call).toEqual(['org-1', 'conversation-1', { participantData: ['read'] }]);
		}
	});

	it('protects organization profile updates inside the repository', async () => {
		const { denied, repository, requirePermission } = createDeniedRepository();

		await expect(
			repository.updateOrganizationProfile({
				organizationId: 'org-1',
				name: 'Updated organization',
				logo: null
			})
		).rejects.toBe(denied);
		expect(requirePermission).toHaveBeenCalledWith('org-1', {
			organization: ['update']
		});
	});

	it('protects member role management inside the repository', async () => {
		const { denied, repository, requirePermission } = createDeniedRepository();

		await expect(
			repository.updateMemberRole({
				organizationId: 'org-1',
				memberId: 'member-1',
				role: 'viewer'
			})
		).rejects.toBe(denied);
		expect(requirePermission).toHaveBeenCalledWith('org-1', {
			memberDirectory: ['manage']
		});
	});
});
