import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime';
import en from '../../../../../../messages/organization-invitations/en.json';
import cs from '../../../../../../messages/organization-invitations/cs.json';
import sk from '../../../../../../messages/organization-invitations/sk.json';
import pl from '../../../../../../messages/organization-invitations/pl.json';
import hu from '../../../../../../messages/organization-invitations/hu.json';
import uk from '../../../../../../messages/organization-invitations/uk.json';
import Invitation from './+page.svelte';
import type { PageProps } from './$types';

vi.mock('$app/paths', () => ({ base: '', assets: '', resolve: (path: string) => path }));
const originalGetLocale = getLocale;
const originalLang = document.documentElement.lang;
afterEach(() => {
	overwriteGetLocale(originalGetLocale);
	document.documentElement.lang = originalLang;
});
const props = (invitation: PageProps['data']['invitation'], form: PageProps['form'] = null) =>
	({
		data: {
			currentUser: {
				id: 'account',
				name: 'Account profile',
				email: 'fixture@example.test',
				image: null,
				avatarSeed: null
			},
			canCreateOrganizationApplication: false,
			isPlatformAdministrator: false,
			hasOrganizations: false,
			organizations: [],
			invitation
		},
		form,
		params: { invitationId: 'synthetic-capability' }
	}) satisfies PageProps;
const invitation: NonNullable<PageProps['data']['invitation']> = {
	organizationName: 'Test organization',
	role: 'participant',
	expiresAt: '2030-01-01T00:00:00.000Z'
};

describe('organization invitation consent screen', () => {
	it('names the intended organization and role and requires explicit plain POST acceptance or rejection', async () => {
		overwriteGetLocale(() => 'en');
		await render(Invitation, props(invitation));
		await expect
			.element(
				page.getByText(
					'You are invited to join Test organization with the role: Participant (no administration access).',
					{ exact: true }
				)
			)
			.toBeVisible();
		await expect
			.element(page.getByRole('button', { name: 'Accept and join organization' }))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Decline invitation' })).toBeVisible();
		expect(
			Array.from(document.querySelectorAll('form')).map((form) => [
				form.getAttribute('method'),
				form.getAttribute('action')
			])
		).toEqual([
			['POST', '?/accept'],
			['POST', '?/reject']
		]);
		expect(document.querySelectorAll('input')).toHaveLength(0);
		// Rendering alone retains both controls; do not submit a POST in an isolated browser test.
		expect(document.querySelector('[role="status"]')).toBeNull();
		expect(document.querySelector('main')).toBeNull();
		expect(document.querySelector('h1')?.parentElement?.tagName).toBe('DIV');
		expect(document.title).toBe(en.organization_invitations_consent_title);
		expect(document.querySelector('meta[name="referrer"]')?.getAttribute('content')).toBe(
			'no-referrer'
		);
	});
	it('offers no mutation controls for unavailable or revoked invitations', async () => {
		overwriteGetLocale(() => 'en');
		await render(Invitation, props(null));
		await expect.element(page.getByText(en.organization_invitations_unavailable)).toBeVisible();
		expect(document.querySelectorAll('form, button')).toHaveLength(0);
	});
	it.each(['accepted', 'declined'] as const)(
		'confirms %s without repeated controls even with invitation data present',
		async (response) => {
			overwriteGetLocale(() => 'en');
			await render(Invitation, props(invitation, { response }));
			await expect
				.element(page.getByRole('status'))
				.toHaveTextContent(
					response === 'accepted'
						? en.organization_invitations_accepted
						: en.organization_invitations_declined
				);
			if (response === 'accepted')
				await expect.element(page.getByText(en.organization_invitations_joined)).toBeVisible();
			else expect(document.body.textContent).not.toContain(en.organization_invitations_joined);
			expect(document.querySelectorAll('form, button')).toHaveLength(0);
		}
	);
	for (const [locale, catalog] of Object.entries({ en, cs, sk, pl, hu, uk })) {
		it(`renders actual ${locale} role, scope, actions, expiry and metadata without translating the organization`, async () => {
			overwriteGetLocale(() => locale as 'en' | 'cs' | 'sk' | 'pl' | 'hu' | 'uk');
			document.documentElement.lang = locale;
			await render(Invitation, props(invitation));
			const invited = catalog.organization_invitations_invited
				.replace('{organization}', invitation.organizationName)
				.replace('{role}', catalog.organization_invitations_role_participant);
			await expect.element(page.getByText(invited, { exact: true })).toBeVisible();
			await expect
				.element(page.getByText(catalog.organization_invitations_consent_scope))
				.toBeVisible();
			await expect
				.element(page.getByRole('button', { name: catalog.organization_invitations_accept }))
				.toBeVisible();
			await expect
				.element(page.getByRole('button', { name: catalog.organization_invitations_decline }))
				.toBeVisible();
			await expect
				.element(
					page.getByText(
						catalog.organization_invitations_expires.replace(
							'{date}',
							new Date(invitation.expiresAt).toLocaleString(locale)
						),
						{ exact: true }
					)
				)
				.toBeVisible();
			await expect
				.element(page.getByRole('link', { name: catalog.organization_invitations_back }))
				.toHaveAttribute('href', '/account');
			expect(document.title).toBe(catalog.organization_invitations_consent_title);
			expect(getLocale()).toBe(locale);
			expect(document.documentElement.lang).toBe(locale);
		});
	}
});
