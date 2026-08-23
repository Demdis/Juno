import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { describe, expect, it, vi } from 'vitest';
import { canViewConversationReport } from './conversation-report-access';

const authorization = (allowed: boolean) =>
	({
		hasConversationPermission: vi.fn().mockResolvedValue(allowed)
	}) as unknown as Pick<OrganizationAuthorization, 'hasConversationPermission'>;

describe('conversation report viewing policy', () => {
	it('allows public reports without consulting organization authorization', async () => {
		const auth = authorization(false);
		await expect(canViewConversationReport('public', auth, 'org', 'conversation')).resolves.toBe(
			true
		);
		expect(auth.hasConversationPermission).not.toHaveBeenCalled();
	});

	it('requires conversation-scoped report read access for private reports', async () => {
		const allowed = authorization(true);
		const denied = authorization(false);
		await expect(
			canViewConversationReport('private', allowed, 'org', 'conversation')
		).resolves.toBe(true);
		await expect(canViewConversationReport('private', denied, 'org', 'conversation')).resolves.toBe(
			false
		);
		expect(allowed.hasConversationPermission).toHaveBeenCalledWith('org', 'conversation', {
			report: ['read']
		});
	});
});
