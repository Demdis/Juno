import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { load } from './+layout.server';

vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: vi.fn()
}));
const authorization = { hasConversationPermission: vi.fn() };
const repository = { findConversationBySlug: vi.fn() };
const ambassadors = { getConversationShell: vi.fn(), findActiveAssignmentSource: vi.fn() };

beforeEach(() => {
	vi.resetAllMocks();
	vi.mocked(createRequestOrganizationsContext).mockReturnValue({
		authorization,
		repository,
		ambassadors
	} as never);
	const conversation = {
		id: 'trusted-conversation',
		slug: 'route-conversation',
		createdAt: new Date('2026-01-01'),
		updatedAt: new Date('2026-01-01')
	};
	ambassadors.getConversationShell.mockResolvedValue(conversation);
	ambassadors.findActiveAssignmentSource.mockResolvedValue(null);
	repository.findConversationBySlug.mockResolvedValue(conversation);
});

describe('precise statement creation presentation capability', () => {
	it.each([
		['owner', true, true],
		['admin', true, true],
		['viewer', false, false],
		['moderator', false, true],
		['scoped viewer', false, false],
		['scoped moderator', false, true],
		['independent create outcome', true, false]
	] as const)('keeps %s creation independent from moderation', async (_role, create, moderate) => {
		authorization.hasConversationPermission.mockImplementation(
			async (_org, _conversation, permission) => {
				if (permission.statement?.includes('create')) return create;
				if (permission.statement?.includes('moderate')) return moderate;
				return true;
			}
		);
		const result = await load({
			params: { organizationSlug: 'route-org', conversationSlug: 'route-conversation' },
			url: new URL('https://example.test/o/route-org/admin/conversations/route-conversation'),
			parent: vi.fn().mockResolvedValue({ organization: { id: 'trusted-org', slug: 'route-org' } })
		} as never);
		expect(result).toMatchObject({
			conversationPermissions: {
				canCreateStatements: create,
				canModerate: moderate,
				canReadStatements: true
			}
		});
		expect(authorization.hasConversationPermission).toHaveBeenCalledWith(
			'trusted-org',
			'trusted-conversation',
			{ statement: ['create'] }
		);
		expect(
			authorization.hasConversationPermission.mock.calls.filter(([, , permission]) =>
				permission.statement?.includes('create')
			)
		).toHaveLength(1);
	});
});
