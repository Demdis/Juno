import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import * as m from '$lib/paraglide/messages';
import { getLocale, setLocale, type Locale } from '$lib/paraglide/runtime';
import Account from './+page.svelte';
import OrganizationRequests from './organization-applications/+page.svelte';
import type { PageData } from './$types';

vi.mock('$app/paths', () => ({ base: '', assets: '', resolve: (path: string) => path }));
const data = () =>
	({
		currentUser: {
			id: 'account',
			name: 'Account profile',
			email: 'fixture@example.test',
			image: null,
			avatarSeed: 'fixed-avatar'
		},
		canCreateOrganizationApplication: false,
		isPlatformAdministrator: false,
		hasOrganizations: true,
		organizations: [],
		conversations: [],
		accountOrganizations: [
			{ id: 'owner', name: 'Owner organization', destination: '/o/owner/admin' },
			{ id: 'scoped', name: 'Scoped organization', destination: '/o/scoped/admin/conversations' },
			{
				id: 'ambassador',
				name: 'Ambassador organization',
				destination: '/o/ambassador/admin/conversations'
			},
			{ id: 'ordinary', name: 'Ordinary organization', destination: null }
		]
	}) satisfies PageData;
const renderAccount = (input: PageData = data()) =>
	render(Account, { data: input, params: {}, form: null });
afterEach(async () => {
	await setLocale('en', { reload: false });
	document.documentElement.lang = 'en';
});
describe('account membership entry', () => {
	it('shows organizations without any voting history and keeps server destinations distinct', async () => {
		await renderAccount();
		await expect
			.element(page.getByRole('heading', { name: m.account_organizations_title() }))
			.toBeVisible();
		await expect.element(page.getByText(m.account_history_empty())).toBeVisible();
		const links = document.querySelectorAll('#account-organizations-heading + p + ul a');
		expect(Array.from(links).map((link) => link.getAttribute('href'))).toEqual([
			'/o/owner/admin',
			'/o/scoped/admin/conversations',
			'/o/ambassador/admin/conversations'
		]);
		expect(
			Array.from(links).every((link) => link.textContent?.includes(m.account_open_workspace()))
		).toBe(true);
	});
	it('ordinary membership has a name and no administration link or leaked IDs', async () => {
		await renderAccount();
		await expect.element(page.getByText('Ordinary organization')).toBeVisible();
		const row = Array.from(document.querySelectorAll('li')).find((item) =>
			item.textContent?.includes('Ordinary organization')
		);
		expect(row?.querySelector('a')).toBeNull();
		expect(row?.textContent).toContain(m.account_member_no_workspace());
		expect(row?.innerHTML).not.toContain('ordinary');
	});
	it('empty memberships omit the section while preserving profile, settings and empty history', async () => {
		const input: PageData = { ...data(), accountOrganizations: [] };
		await renderAccount(input);
		expect(document.getElementById('account-organizations-heading')).toBeNull();
		await expect.element(page.getByRole('heading', { name: 'Account profile' })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: m.account_edit_profile() }))
			.toHaveAttribute('href', '/account/settings');
		await expect.element(page.getByText(m.account_history_empty())).toBeVisible();
	});
	it.each([false, true])(
		'create-application controls retain server permission=%s',
		async (allowed) => {
			await renderAccount({ ...data(), canCreateOrganizationApplication: allowed });
			const create = page.getByRole('link', {
				name: m.account_create_organization() + ' ' + m.account_create_organization_description()
			});
			if (allowed) {
				await expect.element(create).toHaveAttribute('href', '/account/organizations/new');
				expect(
					document.querySelector('a[href="/account/organization-applications"]')
				).not.toBeNull();
			} else {
				await expect.element(create).not.toBeInTheDocument();
				expect(document.querySelector('a[href="/account/organization-applications"]')).toBeNull();
			}
		}
	);
	it('preserves open and closed history links and statuses independently of memberships', async () => {
		await renderAccount({
			...data(),
			conversations: [
				{
					organization: { name: 'History organization', slug: 'history' },
					conversation: { title: 'Open conversation', slug: 'open', status: 'open' }
				},
				{
					organization: { name: 'History organization', slug: 'history' },
					conversation: { title: 'Closed conversation', slug: 'closed', status: 'closed' }
				}
			]
		});
		expect(document.querySelector('a[href="/o/history/c/open"]')?.textContent).toContain(
			m.account_history_open()
		);
		expect(document.querySelector('a[href="/o/history/c/closed"]')?.textContent).toContain(
			m.account_history_closed()
		);
		await expect
			.element(page.getByRole('heading', { name: m.account_organizations_title() }))
			.toBeVisible();
	});
	it.each([
		['en', 'Your organizations', 'Member · No workspace access'],
		['cs', 'Vaše organizace', 'Člen · Bez přístupu do pracovního prostoru'],
		['sk', 'Vaše organizácie', 'Člen · Bez prístupu do pracovného priestoru'],
		['pl', 'Twoje organizacje', 'Członek · Brak dostępu do przestrzeni roboczej'],
		['hu', 'Az Ön szervezetei', 'Tag · Nincs hozzáférés a munkaterülethez'],
		['uk', 'Ваші організації', 'Учасник · Немає доступу до робочого простору']
	] satisfies [Locale, string, string][])(
		'renders official %s messages without translating organization names',
		async (locale, heading, memberCopy) => {
			await setLocale(locale, { reload: false });
			document.documentElement.lang = locale;
			await renderAccount({ ...data(), canCreateOrganizationApplication: true });
			await expect.element(page.getByRole('heading', { name: heading })).toBeVisible();
			await expect.element(page.getByText(memberCopy)).toBeVisible();
			await expect.element(page.getByText('Ordinary organization')).toBeVisible();
			await expect
				.element(page.getByRole('link', { name: m.account_edit_profile() }))
				.toBeVisible();
			await expect
				.element(page.getByRole('heading', { name: m.account_overview_title() }))
				.toBeVisible();
			expect(getLocale()).toBe(locale);
			expect(document.documentElement.lang).toBe(locale);
		}
	);
});

describe('organization request list', () => {
	it.each([
		['en', 'Organization requests', 'Request an organization'],
		['cs', 'Žádosti o organizaci', 'Požádat o organizaci'],
		['sk', 'Žiadosti o organizáciu', 'Požiadať o organizáciu'],
		['pl', 'Wnioski o organizację', 'Złóż wniosek o organizację'],
		['hu', 'Szervezeti kérelmek', 'Szervezet kérelmezése'],
		['uk', 'Заявки на організацію', 'Подати заявку на організацію']
	] satisfies [Locale, string, string][])(
		'offers a direct request action in the %s empty state',
		async (locale, heading, action) => {
			await setLocale(locale, { reload: false });
			await render(OrganizationRequests, {
				data: { ...data(), canCreateOrganizationApplication: true, applications: [] },
				params: {},
				form: null
			});
			await expect.element(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
			await expect
				.element(page.getByRole('region').getByRole('link', { name: action, exact: true }))
				.toHaveAttribute('href', '/account/organizations/new');
			expect(document.title).toBe(`${heading} · Juno`);
		}
	);
	it('does not offer request actions without server permission', async () => {
		await render(OrganizationRequests, {
			data: { ...data(), applications: [] },
			params: {},
			form: null
		});
		expect(document.querySelector('a[href="/account/organizations/new"]')).toBeNull();
		await expect.element(page.getByText(m.account_org_application_empty_title())).toBeVisible();
	});
	it('keeps a pending request visible and disables another request', async () => {
		await render(OrganizationRequests, {
			data: {
				...data(),
				canCreateOrganizationApplication: true,
				applications: [
					{
						id: 'pending-request',
						name: 'Community voices',
						slug: 'community-voices',
						status: 'pending',
						logo: null,
						decisionNote: null,
						createdAt: new Date('2026-01-01T00:00:00Z')
					}
				]
			},
			params: {},
			form: null
		});
		await expect.element(page.getByRole('heading', { name: 'Community voices' })).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: m.account_org_application_new_organization() }))
			.toBeDisabled();
		expect(document.querySelector('a[href="/account/organizations/new"]')).toBeNull();
	});
});
