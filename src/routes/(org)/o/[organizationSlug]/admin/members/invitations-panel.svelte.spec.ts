import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Panel, { invitationLink } from './invitations-panel.svelte';
const remote = vi.hoisted(() => ({
	createOrganizationInvitation: vi.fn(),
	cancelOrganizationInvitation: vi.fn(),
	resendOrganizationInvitation: vi.fn()
}));
const { createOrganizationInvitation, cancelOrganizationInvitation, resendOrganizationInvitation } =
	remote;
import { getLocale, overwriteGetLocale, type Locale } from '$lib/paraglide/runtime';
import {
	organizationInvitationRoleLabel,
	organizationInvitationStatusLabel
} from '$lib/organization-invitation-presentation';
import * as m from '$lib/paraglide/messages';
import en from '../../../../../../../messages/organization-invitations/en.json';
import cs from '../../../../../../../messages/organization-invitations/cs.json';
import sk from '../../../../../../../messages/organization-invitations/sk.json';
import pl from '../../../../../../../messages/organization-invitations/pl.json';
import hu from '../../../../../../../messages/organization-invitations/hu.json';
import uk from '../../../../../../../messages/organization-invitations/uk.json';
vi.mock('./invitations.remote', () => remote);
const originalLocale = getLocale;
const originalLang = document.documentElement.lang;
const email = ['recipient', 'example.test'].join(String.fromCharCode(64));
const id = String(41),
	replacement = String(42);
const row = (
	overrides: Partial<{
		id: string;
		email: string;
		role: string;
		status: string;
		expiresAt: Date;
	}> = {}
) => ({
	id,
	email,
	role: 'viewer',
	status: 'pending',
	expiresAt: new Date('2099-01-01'),
	...overrides
});
const renderPanel = (invitations = [row()]) =>
	render(Panel, { organizationSlug: 'trusted', invitations });
const resend = () =>
	page.getByRole('button', { name: m.organization_invitations_resend(), exact: true });
beforeEach(() => {
	vi.clearAllMocks();
	overwriteGetLocale(() => 'en');
	vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
});
afterEach(() => {
	vi.restoreAllMocks();
	overwriteGetLocale(originalLocale);
	document.documentElement.lang = originalLang;
});
describe('managed admin invitation panel', () => {
	it('creates controlled role and email, blocks pending mutations, then uses canonical rows', async () => {
		let finish!: (rows: ReturnType<typeof row>[]) => void;
		vi.mocked(createOrganizationInvitation).mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					finish = resolve;
				})
		);
		await renderPanel([]);
		expect((document.querySelector('select') as HTMLSelectElement).value).toBe('participant');
		expect(
			Array.from(document.querySelectorAll('select option')).map(
				(o) => (o as HTMLOptionElement).value
			)
		).toEqual(['participant', 'viewer', 'moderator', 'admin']);
		await page.getByRole('textbox', { name: m.organization_invitations_email() }).fill(email);
		await page
			.getByRole('combobox', { name: m.organization_invitations_role() })
			.selectOptions('moderator');
		await page
			.getByRole('button', { name: m.organization_invitations_create(), exact: true })
			.click();
		expect(createOrganizationInvitation).toHaveBeenCalledExactlyOnceWith({
			organizationSlug: 'trusted',
			email,
			role: 'moderator'
		});
		await expect
			.element(page.getByRole('button', { name: m.organization_invitations_create(), exact: true }))
			.toBeDisabled();
		finish([row({ role: 'admin' })]);
		await expect
			.element(page.getByRole('status'))
			.toHaveTextContent(m.organization_invitations_updated());
		await expect
			.element(page.getByRole('button', { name: m.organization_invitations_create(), exact: true }))
			.toBeEnabled();
		expect(document.querySelector('ul')?.textContent).toContain(
			organizationInvitationRoleLabel('admin')
		);
		expect(document.body.textContent).toContain(m.organization_invitations_scope());
	});
	it('disables every mutation and copy control while a resend is pending and reenables on completion', async () => {
		let finish!: (value: unknown) => void;
		resendOrganizationInvitation.mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					finish = resolve;
				})
		);
		await renderPanel();
		await resend().click();
		expect(
			Array.from(document.querySelectorAll('section button')).every(
				(button) => (button as HTMLButtonElement).disabled
			)
		).toBe(true);
		finish({
			outcome: 'renewed',
			invitationId: id,
			invitationPath: invitationLink(id),
			invitations: [row()]
		});
		await expect.element(resend()).toBeEnabled();
		expect(
			Array.from(document.querySelectorAll('section button')).every(
				(button) => !(button as HTMLButtonElement).disabled
			)
		).toBe(true);
	});
	it.each(['renewed', 'replaced'] as const)(
		'renders canonical %s identity and current role, never stale success identity',
		async (outcome) => {
			const returned = outcome === 'replaced' ? replacement : id;
			const old = row({ expiresAt: new Date(0) });
			const rows =
				outcome === 'replaced'
					? [{ ...old, status: 'expired' }, row({ id: returned, role: 'moderator' })]
					: [row({ role: 'admin' })];
			vi.mocked(resendOrganizationInvitation).mockResolvedValueOnce({
				outcome,
				invitationId: returned,
				invitationPath: invitationLink(returned),
				invitations: rows
			});
			await renderPanel([old]);
			expect(document.querySelector('ul')?.textContent).toContain(
				m.organization_invitations_state_expired()
			);
			await resend().click();
			await expect
				.element(page.getByRole('status'))
				.toHaveTextContent(
					outcome === 'replaced'
						? m.organization_invitations_replaced()
						: m.organization_invitations_renewed()
				);
			const copyName =
				outcome === 'replaced'
					? m.organization_invitations_copy_new()
					: m.organization_invitations_copy_renewed();
			await page.getByRole('button', { name: copyName, exact: true }).click();
			expect(navigator.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(
				new URL(invitationLink(returned), location.origin).href
			);
			expect(document.querySelector('ul')?.textContent).toContain(
				organizationInvitationRoleLabel(outcome === 'replaced' ? 'moderator' : 'admin')
			);
			const result = document.querySelector('section > div');
			expect(result?.querySelector('a')?.getAttribute('href')).toBe(invitationLink(returned));
			if (outcome === 'replaced') expect(result?.textContent).not.toContain(invitationLink(id));
		}
	);
	it('announces rejection uncertainty and clears previous success and result link', async () => {
		vi.mocked(resendOrganizationInvitation).mockResolvedValueOnce({
			outcome: 'replaced',
			invitationId: replacement,
			invitationPath: invitationLink(replacement),
			invitations: [row()]
		});
		await renderPanel();
		await resend().click();
		await expect
			.element(
				page.getByRole('button', { name: m.organization_invitations_copy_new(), exact: true })
			)
			.toBeVisible();
		vi.mocked(resendOrganizationInvitation).mockRejectedValueOnce(new Error('denied'));
		await resend().click();
		await expect
			.element(page.getByRole('status'))
			.toHaveTextContent(m.organization_invitations_update_error());
		expect(document.querySelector('section > div')).toBeNull();
		expect(document.body.textContent).not.toContain(m.organization_invitations_replaced());
	});
	it('revokes and renders canonical empty state', async () => {
		vi.mocked(cancelOrganizationInvitation).mockResolvedValueOnce([]);
		await renderPanel();
		await page
			.getByRole('button', { name: m.organization_invitations_revoke(), exact: true })
			.click();
		expect(cancelOrganizationInvitation).toHaveBeenCalledExactlyOnceWith({
			organizationSlug: 'trusted',
			invitationId: id
		});
		await expect
			.element(page.getByText(m.organization_invitations_empty(), { exact: true }))
			.toBeVisible();
	});
	it('keeps a manual link after clipboard failure and announces fallback', async () => {
		vi.mocked(navigator.clipboard.writeText).mockRejectedValueOnce(new Error('denied'));
		await renderPanel();
		await page
			.getByRole('button', { name: m.organization_invitations_copy(), exact: true })
			.click();
		await expect
			.element(page.getByRole('status'))
			.toHaveTextContent(m.organization_invitations_copy_error());
		await expect
			.element(page.getByRole('link', { name: m.organization_invitations_open(), exact: true }))
			.toHaveAttribute('href', invitationLink(id));
	});
	for (const [locale, catalog] of Object.entries({ en, cs, sk, pl, hu, uk })) {
		it(`renders localized statuses, roles, expiry and fallback ${locale}`, async () => {
			overwriteGetLocale(() => locale as Locale);
			document.documentElement.lang = locale;
			const statuses = ['pending', 'accepted', 'rejected', 'canceled', 'expired', 'unknown'];
			const roles = ['participant', 'viewer', 'moderator', 'admin', 'owner', 'unknown'];
			await renderPanel(
				statuses.map((status, i) => row({ id: String(i), status, role: roles[i] }))
			);
			const statusValues = [
				catalog.organization_invitations_state_pending,
				catalog.organization_invitations_state_accepted,
				catalog.organization_invitations_state_declined,
				catalog.organization_invitations_state_revoked,
				catalog.organization_invitations_state_expired,
				catalog.organization_invitations_state_unknown
			];
			const roleValues = [
				catalog.organization_invitations_role_participant,
				catalog.organization_invitations_role_viewer,
				catalog.organization_invitations_role_moderator,
				catalog.organization_invitations_role_admin,
				catalog.organization_invitations_role_owner,
				catalog.organization_invitations_role_unknown
			];
			statuses.forEach((status, i) =>
				expect(organizationInvitationStatusLabel(status)).toBe(statusValues[i])
			);
			roles.forEach((role, i) => expect(organizationInvitationRoleLabel(role)).toBe(roleValues[i]));
			expect(organizationInvitationStatusLabel('unrecognized')).toBe(
				catalog.organization_invitations_state_unknown
			);
			expect(organizationInvitationRoleLabel('unrecognized')).toBe(
				catalog.organization_invitations_role_unknown
			);
			const items = document.querySelectorAll('ul > li');
			statuses.forEach((_, i) => {
				expect(items[i].textContent).toContain(statusValues[i]);
				expect(items[i].textContent).toContain(roleValues[i]);
			});
			expect(items[0].textContent).toContain(
				catalog.organization_invitations_expires.replace(
					'{date}',
					new Date('2099-01-01').toLocaleString(locale)
				)
			);
			expect(document.documentElement.lang).toBe(locale);
			expect(getLocale()).toBe(locale);
		});
	}
});
