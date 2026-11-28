import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { createRequestOrganizationInvitations } from '$lib/server/repositories/organization-invitations';
const mocks = vi.hoisted(() => ({ listMembers: vi.fn(), list: vi.fn() }));
vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsRepository: vi.fn(() => ({ listMembers: mocks.listMembers }))
}));
vi.mock('$lib/server/repositories/organization-invitations', () => ({
	createRequestOrganizationInvitations: vi.fn(async () => ({ list: mocks.list }))
}));
const member = {
	id: String(1),
	userId: String(2),
	role: 'viewer',
	name: 'Fixture',
	email: ['fixture', 'example.test'].join(String.fromCharCode(64)),
	image: null,
	avatarSeed: null,
	createdAt: new Date(0)
};
const canonical = [{ id: String(3), role: 'viewer', status: 'pending' }];
const event = {
	parent: async () => ({ organization: { id: String(4) } }),
	params: { organizationSlug: 'trusted' }
} as Parameters<typeof load>[0];
describe('members loader independent invitation boundary', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.listMembers.mockResolvedValue([member]);
		mocks.list.mockResolvedValue(canonical);
	});
	it('preserves member serialization and uses only trusted route selector for independently awaited invitations', async () => {
		let finish!: () => void;
		mocks.list.mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					finish = () => resolve(canonical);
				})
		);
		const pending = load(event);
		await vi.waitFor(() => expect(mocks.list).toHaveBeenCalledOnce());
		expect(createRequestOrganizationsRepository).toHaveBeenCalledExactlyOnceWith(event);
		expect(mocks.listMembers).toHaveBeenCalledExactlyOnceWith(String(4));
		expect(createRequestOrganizationInvitations).toHaveBeenCalledExactlyOnceWith(event, 'trusted');
		finish();
		expect(await pending).toEqual({
			members: [{ ...member, createdAt: member.createdAt.toISOString() }],
			invitations: canonical
		});
	});
	it('directory denial returns no invitation data', async () => {
		mocks.listMembers.mockRejectedValueOnce(new Error('denied'));
		await expect(load(event)).rejects.toThrow();
		expect(createRequestOrganizationInvitations).not.toHaveBeenCalled();
		expect(mocks.list).not.toHaveBeenCalled();
	});
	it('invitation authorization denial does not return partially loaded members', async () => {
		vi.mocked(createRequestOrganizationInvitations).mockRejectedValueOnce(new Error('denied'));
		await expect(load(event)).rejects.toThrow();
		expect(mocks.list).not.toHaveBeenCalled();
	});
	it('canonical invitation list denial propagates instead of returning partial data', async () => {
		mocks.list.mockRejectedValueOnce(new Error('denied'));
		await expect(load(event)).rejects.toThrow();
		expect(mocks.listMembers).toHaveBeenCalledOnce();
	});
});
