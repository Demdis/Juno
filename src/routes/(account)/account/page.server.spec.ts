import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requirePlatformDatabases } from '$lib/server/db/env';
import { createParticipantHistoryRepository } from '$lib/server/repositories/participant-history';
import { listAccountOrganizations } from '$lib/server/account-organization-discovery';
import { load } from './+page.server';

vi.mock('$lib/server/db/env', () => ({ requirePlatformDatabases: vi.fn() }));
vi.mock('$lib/server/repositories/participant-history', () => ({
	createParticipantHistoryRepository: vi.fn()
}));
vi.mock('$lib/server/account-organization-discovery', () => ({
	listAccountOrganizations: vi.fn()
}));
const listForAccount = vi.fn();
const databases = { controlDatabase: {}, organizationDatabase: {} };
const event = (
	user: { id: string; isAnonymous: boolean } | null = { id: 'same-account', isAnonymous: false }
) => ({
	locals: { user },
	url: new URL('https://example.test/account'),
	platform: undefined
});
beforeEach(() => {
	vi.resetAllMocks();
	vi.mocked(requirePlatformDatabases).mockReturnValue(databases as never);
	vi.mocked(createParticipantHistoryRepository).mockReturnValue({ listForAccount } as never);
	listForAccount.mockResolvedValue([]);
	vi.mocked(listAccountOrganizations).mockResolvedValue([]);
});
describe('account load owns its guard and data boundaries', () => {
	it.each([null, { id: 'anonymous', isAnonymous: true }])(
		'guards independently before bindings, history and membership',
		async (user) => {
			await expect(load(event(user) as never)).rejects.toMatchObject(
				user ? { status: 403 } : { status: 303 }
			);
			expect(requirePlatformDatabases).not.toHaveBeenCalled();
			expect(listAccountOrganizations).not.toHaveBeenCalled();
			expect(createParticipantHistoryRepository).not.toHaveBeenCalled();
		}
	);
	it('retains normal bindings and same-user history while returning memberships without votes', async () => {
		const organizations = [{ id: 'membership', name: 'Organization', destination: null }];
		vi.mocked(listAccountOrganizations).mockResolvedValue(organizations);
		const input = event();
		await expect(load(input as never)).resolves.toEqual({
			conversations: [],
			accountOrganizations: organizations
		});
		expect(requirePlatformDatabases).toHaveBeenCalledExactlyOnceWith(input.platform);
		expect(createParticipantHistoryRepository).toHaveBeenCalledExactlyOnceWith(
			databases.controlDatabase,
			databases.organizationDatabase
		);
		expect(listForAccount).toHaveBeenCalledExactlyOnceWith('same-account');
		expect(listAccountOrganizations).toHaveBeenCalledExactlyOnceWith(input);
	});
	it('starts history and memberships concurrently and preserves history DTO', async () => {
		const history = [
			{
				organization: { name: 'Organization', slug: 'example' },
				conversation: { title: 'Conversation', slug: 'discussion', status: 'open' as const }
			}
		];
		let release: (value: typeof history) => void = () => {
			throw new Error('not initialized');
		};
		listForAccount.mockImplementation(
			() =>
				new Promise<typeof history>((resolve) => {
					release = resolve;
				})
		);
		const pending = load(event() as never);
		expect(listForAccount).toHaveBeenCalledOnce();
		expect(listAccountOrganizations).toHaveBeenCalledOnce();
		release(history);
		await expect(pending).resolves.toEqual({ conversations: history, accountOrganizations: [] });
	});
	it.each(['bindings', 'history', 'memberships'])(
		'fails closed when %s fails',
		async (boundary) => {
			const failure = new Error('boundary failure');
			if (boundary === 'bindings')
				vi.mocked(requirePlatformDatabases).mockImplementation(() => {
					throw failure;
				});
			if (boundary === 'history') listForAccount.mockRejectedValue(failure);
			if (boundary === 'memberships')
				vi.mocked(listAccountOrganizations).mockRejectedValue(failure);
			await expect(load(event() as never)).rejects.toBe(failure);
			if (boundary === 'bindings') expect(listForAccount).not.toHaveBeenCalled();
		}
	);
});
