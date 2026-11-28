import type { Auth } from '$lib/server/auth';
import { describe, expect, it, vi } from 'vitest';
import {
	createOrganizationAuthorization,
	hasOrganizationAdminRights
} from './organization-authorization';

const createAuth = (success: boolean) => {
	const hasPermission = vi.fn().mockResolvedValue({ success });
	return {
		auth: { api: { hasPermission } } as unknown as Auth,
		hasPermission
	};
};

describe('organization administrator authorization', () => {
	it('allows only read operations through a conversation-specific viewer grant', async () => {
		const { auth } = createAuth(false);
		const listConversationGrants = vi
			.fn()
			.mockResolvedValue([{ conversationId: 'conversation-1', accessLevel: 'viewer' }]);
		const authorization = createOrganizationAuthorization(
			auth,
			{ id: 'user-1', isAnonymous: false } as NonNullable<App.Locals['user']>,
			new Headers(),
			'/o/demo/admin/conversations/conversation-1',
			{ listConversationGrants }
		);

		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-1', {
				statement: ['read']
			})
		).resolves.toBe(true);
		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-1', {
				statement: ['moderate']
			})
		).resolves.toBe(false);
		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-1', {
				report: ['read']
			})
		).resolves.toBe(true);
		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-1', {
				report: ['edit']
			})
		).resolves.toBe(false);
		expect(listConversationGrants).toHaveBeenCalledTimes(4);
	});

	it('limits a conversation-specific moderator grant to moderation in that conversation', async () => {
		const { auth } = createAuth(false);
		const authorization = createOrganizationAuthorization(
			auth,
			{ id: 'user-1', isAnonymous: false } as NonNullable<App.Locals['user']>,
			new Headers(),
			'/o/demo/admin/conversations/conversation-1',
			{
				listConversationGrants: vi
					.fn()
					.mockResolvedValue([{ conversationId: 'conversation-1', accessLevel: 'moderator' }])
			}
		);

		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-1', {
				statement: ['moderate']
			})
		).resolves.toBe(true);
		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-2', {
				statement: ['moderate']
			})
		).resolves.toBe(false);
		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-1', {
				conversation: ['update']
			})
		).resolves.toBe(false);
		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-1', {
				source: ['read']
			})
		).resolves.toBe(false);
		await expect(
			authorization.hasConversationPermission('org-1', 'conversation-1', {
				ambassadorAssignment: ['manage']
			})
		).resolves.toBe(false);
	});

	it('uses the request membership role for repeated organization permission checks', async () => {
		const { auth, hasPermission } = createAuth(false);
		const getOrganizationRole = vi.fn().mockResolvedValue('admin');
		const authorization = createOrganizationAuthorization(
			auth,
			{ id: 'user-1', isAnonymous: false } as NonNullable<App.Locals['user']>,
			new Headers(),
			'/o/demo/admin/conversations/conversation-1',
			undefined,
			{ getOrganizationRole }
		);

		await expect(authorization.has('org-1', { conversation: ['update'] })).resolves.toBe(true);
		await expect(authorization.has('org-1', { memberDirectory: ['read'] })).resolves.toBe(true);
		expect(getOrganizationRole).toHaveBeenCalledTimes(2);
		expect(hasPermission).not.toHaveBeenCalled();
	});

	it('checks the organization update permission in the requested organization', async () => {
		const { auth, hasPermission } = createAuth(true);
		const headers = new Headers({ cookie: 'session=test' });

		await expect(hasOrganizationAdminRights(auth, headers, 'org-123')).resolves.toBe(true);
		expect(hasPermission).toHaveBeenCalledWith({
			headers,
			body: {
				organizationId: 'org-123',
				permissions: { organization: ['update'] }
			}
		});
	});

	it('denies users without organization administration rights', async () => {
		const { auth } = createAuth(false);

		await expect(hasOrganizationAdminRights(auth, new Headers(), 'org-123')).resolves.toBe(false);
	});
});
