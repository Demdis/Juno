import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as m from '$lib/paraglide/messages';
import { canCreateOrganizationApplication } from '$lib/server/account-authorization';
import { listAccountOrganizations } from '$lib/server/account-organization-discovery';
import { isPlatformAdministrator } from '$lib/server/platform-authorization';
import { load } from './+layout.server';

vi.mock('$lib/server/account-authorization', () => ({ canCreateOrganizationApplication: vi.fn() }));
vi.mock('$lib/server/account-organization-discovery', () => ({
	listAccountOrganizations: vi.fn()
}));
vi.mock('$lib/server/platform-authorization', () => ({ isPlatformAdministrator: vi.fn() }));
const permanent = {
	id: 'account',
	name: 'Account',
	email: 'fixture@example.test',
	isAnonymous: false
};
const event = (user: typeof permanent | null, invitation = false) => ({
	locals: { user, auth: {} },
	url: new URL(
		invitation
			? 'https://example.test/account/invitations/synthetic-capability'
			: 'https://example.test/account/settings'
	),
	route: {
		id: invitation ? '/(account)/account/invitations/[invitationId]' : '/(account)/account/settings'
	},
	platform: undefined
});
const untouched = () => {
	expect(canCreateOrganizationApplication).not.toHaveBeenCalled();
	expect(listAccountOrganizations).not.toHaveBeenCalled();
	expect(isPlatformAdministrator).not.toHaveBeenCalled();
};
beforeEach(() => {
	vi.resetAllMocks();
	vi.mocked(canCreateOrganizationApplication).mockResolvedValue(true);
	vi.mocked(isPlatformAdministrator).mockReturnValue(false);
	vi.mocked(listAccountOrganizations).mockResolvedValue([]);
});
describe('account group layout guard', () => {
	it('redirects anonymous invitation recipients before all dependency calls', async () => {
		const input = event({ ...permanent, isAnonymous: true }, true);
		await expect(load(input as never)).rejects.toMatchObject({
			status: 303,
			location: `/auth/sign-in?redirectTo=${encodeURIComponent(input.url.pathname)}`
		});
		untouched();
	});
	it('keeps other anonymous account routes forbidden with the existing localized denial', async () => {
		await expect(load(event({ ...permanent, isAnonymous: true }) as never)).rejects.toMatchObject({
			status: 403,
			body: { message: m.organization_authorization_permanent_account_required() }
		});
		untouched();
	});
	it('uses canonical route ID, not a browser-controlled pathname, for the exception', async () => {
		const input = event({ ...permanent, isAnonymous: true }, true);
		input.route.id = '/(account)/account/settings';
		await expect(load(input as never)).rejects.toMatchObject({ status: 403 });
		untouched();
	});
	it.each([false, true])(
		'preserves absent-user sign-in redirect, invitation=%s',
		async (invitation) => {
			const input = event(null, invitation);
			await expect(load(input as never)).rejects.toMatchObject({
				status: 303,
				location: `/auth/sign-in?redirectTo=${encodeURIComponent(input.url.pathname)}`
			});
			untouched();
		}
	);
	it('does not highlight requests for participant-only members or expose workspace links for them', async () => {
		vi.mocked(listAccountOrganizations).mockResolvedValue([
			{ id: 'member', name: 'Member organization', destination: null }
		]);
		await expect(load(event(permanent) as never)).resolves.toMatchObject({
			hasOrganizations: true,
			organizations: []
		});
	});
	it('preserves the authorized organization destinations for workspace navigation', async () => {
		const organizations = [
			{ id: 'owner', name: 'Owner organization', destination: '/o/owner/admin' as const },
			{
				id: 'scoped',
				name: 'Scoped organization',
				destination: '/o/scoped/admin/conversations' as const
			}
		];
		vi.mocked(listAccountOrganizations).mockResolvedValue(organizations);
		await expect(load(event(permanent) as never)).resolves.toMatchObject({
			hasOrganizations: true,
			organizations
		});
	});
	it.each([false, true])(
		'preserves permanent-user DTO and exact service calls, invitation=%s',
		async (invitation) => {
			const input = event(permanent, invitation);
			await expect(load(input as never)).resolves.toEqual({
				currentUser: {
					id: permanent.id,
					name: permanent.name,
					email: permanent.email,
					image: null,
					avatarSeed: null
				},
				canCreateOrganizationApplication: true,
				isPlatformAdministrator: false,
				hasOrganizations: false,
				organizations: []
			});
			expect(canCreateOrganizationApplication).toHaveBeenCalledExactlyOnceWith(
				input.locals.auth,
				permanent.id
			);
			expect(listAccountOrganizations).toHaveBeenCalledExactlyOnceWith(input);
			expect(isPlatformAdministrator).toHaveBeenCalledExactlyOnceWith(permanent, undefined);
		}
	);
});
