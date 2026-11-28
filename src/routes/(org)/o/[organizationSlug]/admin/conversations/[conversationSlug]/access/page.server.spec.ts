import { beforeEach, describe, expect, it, vi } from 'vitest';
import { error } from '@sveltejs/kit';
import { createRequestOrganizationsRepository } from '$lib/server/repositories/request-organizations';
import { load } from './+page.server';

vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsRepository: vi.fn()
}));
vi.mock('$lib/paraglide/messages', () => ({
	organization_admin_organization_not_found: () => 'Organization not found',
	organization_admin_conversation_not_found: () => 'Conversation not found'
}));

const repository = {
	findOrganizationBySlug: vi.fn(),
	findConversationBySlug: vi.fn(),
	requireConversationPermission: vi.fn(),
	listConversationAccessGrants: vi.fn(),
	searchConversationAccessCandidates: vi.fn()
};
const event = () =>
	({
		params: { organizationSlug: 'route-org', conversationSlug: 'route-conversation' },
		url: new URL('https://example.test/access?organizationId=foreign&conversationId=foreign'),
		parent: vi.fn().mockResolvedValue({
			organization: { id: 'foreign-org' },
			conversation: { id: 'foreign-conversation' },
			conversationPermissions: { canManageAccess: true }
		})
	}) as never;

beforeEach(() => {
	vi.resetAllMocks();
	vi.mocked(createRequestOrganizationsRepository).mockReturnValue(repository as never);
	repository.findOrganizationBySlug.mockResolvedValue({ id: 'trusted-org' });
	repository.findConversationBySlug.mockResolvedValue({ id: 'trusted-conversation' });
	repository.requireConversationPermission.mockResolvedValue(undefined);
});

describe('conversation access page load authorization', () => {
	// Role policy stays in the authorization boundary; these are its allowed/denied outcomes.
	it.each(['owner', 'admin'])('allows the repository-authorized %s with minimal data', async () => {
		const request = event();
		await expect(load(request)).resolves.toEqual({});
		expect(createRequestOrganizationsRepository).toHaveBeenCalledExactlyOnceWith(request);
		expect(repository.findOrganizationBySlug).toHaveBeenCalledExactlyOnceWith('route-org');
		expect(repository.findConversationBySlug).toHaveBeenCalledExactlyOnceWith(
			'trusted-org',
			'route-conversation'
		);
		expect(repository.requireConversationPermission).toHaveBeenCalledExactlyOnceWith(
			'trusted-org',
			'trusted-conversation',
			{ conversationAccess: ['manage'] }
		);
	});

	it.each(['scoped viewer', 'scoped moderator', 'participant'])(
		'propagates denial for %s before successful page data or access queries',
		async () => {
			repository.requireConversationPermission.mockImplementationOnce(async () => error(403));
			await expect(load(event())).rejects.toMatchObject({ status: 403 });
			expect(repository.listConversationAccessGrants).not.toHaveBeenCalled();
			expect(repository.searchConversationAccessCandidates).not.toHaveBeenCalled();
		}
	);

	it('preserves an earlier conversation read denial (for example an unassigned participant)', async () => {
		repository.findConversationBySlug.mockImplementationOnce(async () => error(403));
		await expect(load(event())).rejects.toMatchObject({ status: 403 });
		expect(repository.requireConversationPermission).not.toHaveBeenCalled();
		expect(repository.listConversationAccessGrants).not.toHaveBeenCalled();
		expect(repository.searchConversationAccessCandidates).not.toHaveBeenCalled();
	});

	it('returns the existing localized organization 404 before conversation lookup', async () => {
		repository.findOrganizationBySlug.mockResolvedValueOnce(undefined);
		await expect(load(event())).rejects.toMatchObject({
			status: 404,
			body: { message: 'Organization not found' }
		});
		expect(repository.findConversationBySlug).not.toHaveBeenCalled();
		expect(repository.requireConversationPermission).not.toHaveBeenCalled();
	});

	it('returns the existing localized conversation 404 within the trusted organization', async () => {
		repository.findConversationBySlug.mockResolvedValueOnce(undefined);
		await expect(load(event())).rejects.toMatchObject({
			status: 404,
			body: { message: 'Conversation not found' }
		});
		expect(repository.findConversationBySlug).toHaveBeenCalledExactlyOnceWith(
			'trusted-org',
			'route-conversation'
		);
		expect(repository.requireConversationPermission).not.toHaveBeenCalled();
	});

	it('waits for permission and does not use parent presentation flags as authority', async () => {
		let allow!: () => void;
		const permission = new Promise<void>((resolve) => {
			allow = resolve;
		});
		let checked!: () => void;
		const started = new Promise<void>((resolve) => {
			checked = resolve;
		});
		repository.requireConversationPermission.mockImplementationOnce(() => {
			checked();
			return permission;
		});
		const request = event();
		let completed = false;
		const result = Promise.resolve(load(request)).then((data) => {
			completed = true;
			return data;
		});
		await started;
		await Promise.resolve();
		expect(completed).toBe(false);
		expect((request as unknown as { parent: unknown }).parent).not.toHaveBeenCalled();
		allow();
		await expect(result).resolves.toEqual({});
	});
});
