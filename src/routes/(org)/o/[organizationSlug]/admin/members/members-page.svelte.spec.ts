import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Members from './+page.svelte';
import type { PageData } from './$types';
import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime';
import * as m from '$lib/paraglide/messages';
const remote = vi.hoisted(() => ({
	createOrganizationInvitation: vi.fn(),
	cancelOrganizationInvitation: vi.fn(),
	resendOrganizationInvitation: vi.fn()
}));
vi.mock('./invitations.remote', () => remote);
const originalLocale = getLocale;
const originalLang = document.documentElement.lang;
const email = ['fixture', 'example.test'].join(String.fromCharCode(64));
const invitation = (id: string) => ({
	id,
	email,
	role: 'viewer' as const,
	status: 'pending' as const,
	expiresAt: new Date('2099-01-01'),
	createdAt: new Date(0),
	organizationId: String(1),
	inviterId: String(2)
});
const data = (id: string): PageData => ({
	organization: { id, slug: 'organization-' + id, name: 'Organization ' + id, logo: null },
	availableOrganizations: [],
	membership: { id: String(3), role: 'admin' },
	permissions: {
		canReadWorkspace: true,
		canManageMembers: true,
		canUpdateOrganization: true,
		canCreateConversation: true,
		canUpdateConversation: true,
		canManageFlow: true,
		canModerate: true,
		canReadReports: true,
		canReadSources: true,
		canEditSources: true
	},
	currentUser: { id: String(2), name: 'Current fixture', email, image: null, avatarSeed: null },
	isPlatformAdministrator: false,
	invitations: [invitation(id)],
	members: [
		['owner', String(4), 'Owner fixture'],
		['admin', String(2), 'Self fixture'],
		['viewer', String(5), 'Other fixture']
	].map(([role, userId, name], i) => ({
		id: String(i),
		userId,
		role,
		name,
		email,
		image: null,
		avatarSeed: null,
		createdAt: new Date(0).toISOString()
	}))
});
beforeEach(() => {
	vi.clearAllMocks();
	overwriteGetLocale(() => 'en');
});
afterEach(() => {
	vi.restoreAllMocks();
	overwriteGetLocale(originalLocale);
	document.documentElement.lang = originalLang;
});
describe('members page integration', () => {
	it('preserves member table, owner/self controls and action form while resetting refreshed panel on trusted organization change', async () => {
		const first = data(String(11)),
			next = data(String(12));
		const view = await render(Members, {
			data: first,
			form: null,
			params: { organizationSlug: first.organization.slug }
		});
		await expect
			.element(page.getByRole('heading', { name: m.organization_invitations_title(), exact: true }))
			.toBeVisible();
		expect(document.querySelectorAll('table tbody tr')).toHaveLength(3);
		expect(document.querySelectorAll('form[action="?/updateRole"]')).toHaveLength(1);
		expect(document.querySelector('table')?.textContent).toContain(
			m.organization_admin_role_managed_owner()
		);
		expect(document.querySelector('table')?.textContent).toContain(
			m.organization_admin_role_yours()
		);
		const oldId = String(51);
		remote.resendOrganizationInvitation.mockResolvedValueOnce({
			outcome: 'replaced',
			invitationId: oldId,
			invitationPath: `/account/invitations/${oldId}`,
			invitations: [invitation(oldId)]
		});
		await page
			.getByRole('button', { name: m.organization_invitations_resend(), exact: true })
			.click();
		await expect
			.element(
				page.getByRole('button', { name: m.organization_invitations_copy_new(), exact: true })
			)
			.toBeVisible();
		expect(document.querySelector(`a[href="/account/invitations/${oldId}"]`)).not.toBeNull();
		await view.rerender({
			data: next,
			form: null,
			params: { organizationSlug: next.organization.slug }
		});
		expect(document.querySelector(`a[href="/account/invitations/${oldId}"]`)).toBeNull();
		expect(
			document.querySelector(`a[href="/account/invitations/${first.invitations[0].id}"]`)
		).toBeNull();
		expect(
			document.querySelector(`a[href="/account/invitations/${next.invitations[0].id}"]`)
		).not.toBeNull();
		expect(document.querySelector('section > div')).toBeNull();
		expect(document.querySelector('section [role="status"]')).toBeNull();
		expect(document.querySelectorAll('table tbody tr')).toHaveLength(3);
		expect(document.querySelector('select')?.value).toBe('participant');
	});
});
