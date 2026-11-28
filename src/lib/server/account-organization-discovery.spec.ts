import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listAccountOrganizations } from './account-organization-discovery';
import { createRequestOrganizationsContext } from './repositories/request-organizations';

vi.mock('./repositories/request-organizations', () => ({
	createRequestOrganizationsContext: vi.fn()
}));
const listOrganizations = vi.fn();
const authorization = { has: vi.fn(), listGrantedConversationIds: vi.fn() };
const ambassadors = { listAssignedConversationSummaries: vi.fn() };
const organization = {
	id: 'member-org',
	name: 'Organization',
	slug: 'example',
	privateExtra: 'omit'
};
const event = (
	user: { id: string; isAnonymous: boolean; role?: string } | null = {
		id: 'account',
		isAnonymous: false
	}
) => ({
	locals: {
		user,
		session: { activeOrganizationId: 'foreign' },
		auth: { api: { listOrganizations } }
	},
	request: new Request('https://example.test/account?organizationId=foreign&destination=/admin'),
	url: new URL('https://example.test/account?organizationId=foreign'),
	platform: undefined
});
const discover = (input = event()) => listAccountOrganizations(input as never);
beforeEach(() => {
	vi.resetAllMocks();
	listOrganizations.mockResolvedValue([organization]);
	authorization.has.mockResolvedValue(false);
	authorization.listGrantedConversationIds.mockResolvedValue([]);
	ambassadors.listAssignedConversationSummaries.mockResolvedValue([]);
	vi.mocked(createRequestOrganizationsContext).mockReturnValue({
		authorization,
		ambassadors
	} as never);
});

describe('permanent account membership discovery', () => {
	it.each([null, { id: 'anonymous', isAnonymous: true }])(
		'guards before memberships and context',
		async (user) => {
			await expect(discover(event(user))).rejects.toMatchObject(
				user ? { status: 403 } : { status: 303 }
			);
			expect(listOrganizations).not.toHaveBeenCalled();
			expect(createRequestOrganizationsContext).not.toHaveBeenCalled();
		}
	);
	it('returns empty before requiring request context or database bindings', async () => {
		listOrganizations.mockResolvedValue([]);
		await expect(discover()).resolves.toEqual([]);
		expect(createRequestOrganizationsContext).not.toHaveBeenCalled();
	});
	it.each(['owner', 'global viewer', 'global moderator'])(
		'uses workspace service outcome, not %s role labels',
		async () => {
			authorization.has.mockResolvedValue(true);
			await expect(discover()).resolves.toEqual([
				{ id: organization.id, name: organization.name, destination: '/o/example/admin' }
			]);
			expect(authorization.has).toHaveBeenCalledExactlyOnceWith(organization.id, {
				workspace: ['read']
			});
			expect(authorization.listGrantedConversationIds).not.toHaveBeenCalled();
			expect(ambassadors.listAssignedConversationSummaries).not.toHaveBeenCalled();
		}
	);
	it.each(['viewer', 'moderator'])(
		'uses scoped %s grant outcome without widening to workspace',
		async () => {
			authorization.listGrantedConversationIds.mockResolvedValue(['conversation']);
			await expect(discover()).resolves.toEqual([
				{
					id: organization.id,
					name: organization.name,
					destination: '/o/example/admin/conversations'
				}
			]);
			expect(authorization.listGrantedConversationIds).toHaveBeenCalledExactlyOnceWith(
				organization.id
			);
			expect(ambassadors.listAssignedConversationSummaries).not.toHaveBeenCalled();
		}
	);
	it('discovers assignment-only membership through its owning repository', async () => {
		ambassadors.listAssignedConversationSummaries.mockResolvedValue([{ id: 'assigned' }]);
		await expect(discover()).resolves.toEqual([
			{
				id: organization.id,
				name: organization.name,
				destination: '/o/example/admin/conversations'
			}
		]);
		expect(ambassadors.listAssignedConversationSummaries).toHaveBeenCalledExactlyOnceWith(
			organization.id
		);
	});
	it('ordinary membership remains visible without any administration authority', async () => {
		await expect(discover()).resolves.toEqual([
			{ id: organization.id, name: organization.name, destination: null }
		]);
	});
	it('grant and assignment overlap short-circuits assignment lookup', async () => {
		authorization.listGrantedConversationIds.mockResolvedValue(['overlap']);
		ambassadors.listAssignedConversationSummaries.mockRejectedValue(new Error('unused'));
		await expect(discover()).resolves.toHaveLength(1);
		expect(ambassadors.listAssignedConversationSummaries).not.toHaveBeenCalled();
	});
	it('ignores active preference, client IDs, platform role and API extras', async () => {
		const input = event({ id: 'account', isAnonymous: false, role: 'admin' });
		await expect(discover(input)).resolves.toEqual([
			{ id: organization.id, name: organization.name, destination: null }
		]);
		expect(listOrganizations).toHaveBeenCalledExactlyOnceWith({ headers: input.request.headers });
		expect(createRequestOrganizationsContext).toHaveBeenCalledExactlyOnceWith(input);
		expect(authorization.has).toHaveBeenCalledExactlyOnceWith('member-org', {
			workspace: ['read']
		});
	});
	it('sorts multiple organizations by name with explicit three-field projection', async () => {
		listOrganizations.mockResolvedValue([
			{ ...organization, id: 'z', name: 'Zulu' },
			{ ...organization, id: 'a', name: 'Alpha' }
		]);
		const result = await discover();
		expect(result.map((item) => item.name)).toEqual(['Alpha', 'Zulu']);
		expect(
			result.every((item) => Object.keys(item).sort().join(',') === 'destination,id,name')
		).toBe(true);
	});
	it.each([true, false])('encodes hostile slug for workspace=%s', async (workspace) => {
		listOrganizations.mockResolvedValue([{ ...organization, slug: 'space/slash?query#fragment%' }]);
		authorization.has.mockResolvedValue(workspace);
		authorization.listGrantedConversationIds.mockResolvedValue(['grant']);
		const result = await discover();
		expect(result[0].destination).toBe(
			'/o/space%2Fslash%3Fquery%23fragment%25/admin' + (workspace ? '' : '/conversations')
		);
	});
	it.each(['memberships', 'workspace', 'grants', 'assignments'] as const)(
		'propagates %s boundary failure rather than fake empty results',
		async (boundary) => {
			const failure = new Error('boundary failure');
			({
				memberships: listOrganizations,
				workspace: authorization.has,
				grants: authorization.listGrantedConversationIds,
				assignments: ambassadors.listAssignedConversationSummaries
			})[boundary].mockRejectedValue(failure);
			await expect(discover()).rejects.toBe(failure);
		}
	);
});
