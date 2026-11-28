import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import * as m from '$lib/paraglide/messages';
import { getLocale, setLocale, type Locale } from '$lib/paraglide/runtime';
import Overview from './+page.svelte';
import ConversationList from './conversations/+page.svelte';
import SidebarFixture from './sidebar-discovery.spec-fixture.svelte';
import {
	assigned,
	commonData,
	generic,
	listData,
	organization,
	overviewData
} from './discovery.spec-fixtures';

vi.mock('$app/paths', () => ({ base: '', assets: '', resolve: (path: string) => path }));
beforeEach(async () => {
	await page.viewport(1280, 900);
});
afterEach(async () => {
	await setLocale('en', { reload: false });
	document.documentElement.lang = 'en';
});
const params = { organizationSlug: 'example' };
const renderOverview = (owner = false) =>
	render(Overview, { data: overviewData(owner), params, form: null });
const renderList = (data = listData()) => render(ConversationList, { data, params, form: null });
const sidebarProps = (owner = false) => {
	const context = commonData(owner);
	return {
		currentPath: '/o/example/admin',
		currentUser: context.currentUser,
		organization,
		organizations: context.availableOrganizations,
		isPlatformAdministrator: false,
		permissions: context.permissions
	};
};

describe('assigned workspace overview', () => {
	it('renders scoped counts, safe discovery links, and no private member card or owner control', async () => {
		await renderOverview();
		await expect
			.element(page.getByText(m.organization_workspace_assigned_description()))
			.toBeVisible();
		await expect.element(page.getByText(m.organization_workspace_assigned_current())).toBeVisible();
		await expect
			.element(
				page.getByRole('link', { name: m.organization_admin_summary_members(), exact: true })
			)
			.not.toBeInTheDocument();
		await expect
			.element(page.getByRole('link', { name: m.organization_admin_create_conversation() }))
			.not.toBeInTheDocument();
		await expect
			.element(page.getByRole('link', { name: 'Assigned discussion' }))
			.toHaveAttribute('href', '/o/example/admin/conversations/assigned-discussion');
		await expect
			.element(
				page.getByRole('link', { name: m.organization_admin_summary_conversations(), exact: true })
			)
			.toHaveAttribute('href', '/o/example/admin/conversations');
		const summary = document.querySelector('section');
		expect(summary?.textContent).toContain('1');
		expect(summary?.textContent).not.toContain(m.organization_admin_summary_members());
		expect(document.querySelector('a[href$="/members"]')).toBeNull();
	});
	it('owner retains create and member links, all using the trusted organization prefix', async () => {
		await renderOverview(true);
		await expect
			.element(page.getByRole('link', { name: m.organization_admin_create_conversation() }))
			.toHaveAttribute('href', '/o/example/admin/conversations/new');
		await expect
			.element(
				page.getByRole('link', { name: m.organization_admin_summary_members(), exact: true })
			)
			.toHaveAttribute('href', '/o/example/admin/members');
		await expect.element(page.getByText('7', { exact: true })).toBeVisible();
		await expect
			.element(page.getByText(m.organization_admin_signed_in_as({ role: 'owner' })))
			.toBeVisible();
	});
	it('empty assigned overview uses finalized copy without member information', async () => {
		const data = overviewData();
		data.summary = {
			...data.summary,
			conversations: 0,
			openConversations: 0,
			currentConversations: []
		};
		await render(Overview, { data, params, form: null });
		await expect.element(page.getByText(m.organization_workspace_no_current())).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: 'Assigned discussion' }))
			.not.toBeInTheDocument();
	});
});

describe('assigned conversation discovery list', () => {
	it('shows restricted assignment destination and combined count without private source/metrics fields', async () => {
		const data = listData();
		data.conversations = [generic];
		await renderList(data);
		await expect
			.element(page.getByRole('link', { name: /Assigned discussion/ }))
			.toHaveAttribute('href', '/o/example/admin/conversations/assigned-discussion/ambassador');
		await expect
			.element(
				page.getByRole('button', { name: `${m.organization_admin_status_all()} 2`, exact: true })
			)
			.toBeVisible();
		await expect
			.element(
				page.getByRole('button', { name: `${m.organization_admin_status_open()} 1`, exact: true })
			)
			.toBeVisible();
		await expect
			.element(
				page.getByRole('button', { name: `${m.organization_admin_status_draft()} 1`, exact: true })
			)
			.toBeVisible();
		await expect
			.element(page.getByText(m.organization_admin_conversations_shared_description()))
			.toBeVisible();
		const section = document.querySelector(
			'section[aria-labelledby="ambassador-conversations-title"]'
		);
		expect(section?.querySelectorAll('a')).toHaveLength(1);
		expect(section?.textContent).not.toMatch(/source|participant|99/);
		await expect
			.element(page.getByRole('link', { name: m.organization_admin_create_conversation() }))
			.not.toBeInTheDocument();
	});
	it('title search and status filters apply to assignments and preserve unfiltered counts', async () => {
		const data = listData();
		data.conversations = [generic];
		await renderList(data);
		await userEvent.fill(page.getByRole('searchbox'), 'Assigned');
		await expect.element(page.getByRole('link', { name: /Assigned discussion/ })).toBeVisible();
		await expect
			.element(page.getByRole('link', { name: 'Generic discussion', exact: true }))
			.not.toBeInTheDocument();
		await userEvent.click(
			page.getByRole('button', { name: `${m.organization_admin_status_draft()} 1`, exact: true })
		);
		await expect
			.element(page.getByRole('link', { name: /Assigned discussion/ }))
			.not.toBeInTheDocument();
		await expect
			.element(page.getByText(m.organization_admin_no_matching_conversations()).first())
			.toBeVisible();
		await userEvent.fill(page.getByRole('searchbox'), 'Generic');
		await expect
			.element(page.getByRole('link', { name: 'Generic discussion', exact: true }).last())
			.toBeVisible();
	});
	it('assignment-only no-match state does not claim the organization has no conversations', async () => {
		await renderList();
		await userEvent.fill(page.getByRole('searchbox'), 'not present');
		await expect
			.element(page.getByText(m.organization_admin_no_matching_conversations()))
			.toBeVisible();
		await expect
			.element(page.getByText(m.organization_admin_no_shared_conversations()))
			.not.toBeInTheDocument();
		await expect.element(page.getByRole('table')).not.toBeInTheDocument();
	});
	it('zero discovery uses the scoped empty state', async () => {
		const data = listData();
		data.assignedConversations = [];
		await renderList(data);
		await expect
			.element(page.getByText(m.organization_admin_no_shared_conversations()).last())
			.toBeVisible();
		await expect
			.element(page.getByRole('heading', { name: m.organization_workspace_ambassador_title() }))
			.not.toBeInTheDocument();
	});
	it('route-deduplicated overlap renders only the generic destination', async () => {
		const data = listData();
		data.conversations = [
			{ ...generic, id: assigned.id, title: assigned.title, slug: assigned.slug }
		];
		data.assignedConversations = [];
		await renderList(data);
		expect(document.querySelectorAll('a[href$="/ambassador"]')).toHaveLength(0);
		await expect
			.element(page.getByRole('link', { name: 'Assigned discussion', exact: true }).last())
			.toHaveAttribute('href', '/o/example/admin/conversations/assigned-discussion');
		await expect
			.element(
				page.getByRole('button', { name: `${m.organization_admin_status_all()} 1`, exact: true })
			)
			.toBeVisible();
	});
});

describe('overview navigation is presentation, not expanded authority', () => {
	it('eligible assigned member sees Overview but no Members/Settings/Sources/legacy iframe', async () => {
		await render(SidebarFixture, sidebarProps());
		await expect
			.element(
				page.getByRole('link', { name: m.organization_admin_navigation_overview(), exact: true })
			)
			.toHaveAttribute('href', '/o/example/admin');
		await expect
			.element(
				page.getByRole('link', {
					name: m.organization_admin_navigation_conversations(),
					exact: true
				})
			)
			.toHaveAttribute('href', '/o/example/admin/conversations');
		for (const name of [
			m.organization_admin_navigation_members(),
			m.organization_admin_navigation_settings(),
			m.organization_sources_navigation(),
			m.conversation_embed_navigation_iframe()
		]) {
			await expect.element(page.getByRole('link', { name, exact: true })).not.toBeInTheDocument();
		}
	});
	it('current organization absent from eligible options does not receive Overview', async () => {
		const props = sidebarProps();
		props.organizations = [{ ...props.organizations[0], id: 'other-org' }];
		await render(SidebarFixture, props);
		await expect
			.element(
				page.getByRole('link', { name: m.organization_admin_navigation_overview(), exact: true })
			)
			.not.toBeInTheDocument();
		await expect
			.element(page.getByRole('link', { name: /Example workspace/ }))
			.toHaveAttribute('href', '/o/example/admin/conversations');
	});
	it('workspace owner retains all existing permission-gated navigation including legacy iframe', async () => {
		await render(SidebarFixture, sidebarProps(true));
		for (const [name, suffix] of [
			[m.organization_admin_navigation_overview(), ''],
			[m.organization_admin_navigation_members(), '/members'],
			[m.organization_admin_navigation_settings(), '/settings'],
			[m.organization_sources_navigation(), '/sources']
		])
			await expect
				.element(page.getByRole('link', { name, exact: true }))
				.toHaveAttribute('href', `/o/example/admin${suffix}`);
		await expect
			.element(page.getByRole('link', { name: m.conversation_embed_navigation_iframe() }))
			.not.toBeInTheDocument();
	});
	it('switcher submits only organization ID to the existing server action', async () => {
		const props = sidebarProps();
		props.organizations.push({
			...organization,
			id: 'second-org',
			name: 'Second workspace',
			slug: 'second',
			destination: '/o/second/admin/conversations'
		});
		await render(SidebarFixture, props);
		await userEvent.click(
			page.getByRole('button', {
				name: m.organization_admin_switcher_accessible_label({ organization: organization.name })
			})
		);
		const forms = [...document.querySelectorAll('form')].filter((form) =>
			form.getAttribute('action')?.includes('switchOrganization')
		);
		expect(forms).toHaveLength(2);
		for (const form of forms) {
			expect(form.getAttribute('action')).toBe('/o/example/admin?/switchOrganization');
			expect([...form.querySelectorAll('input')].map((input) => input.name)).toEqual([
				'organizationId'
			]);
		}
	});
});

const localeDescriptions: Array<[Locale, string]> = [
	[
		'en',
		'Only conversations shared with you are shown. These counts do not include other organization conversations.'
	],
	[
		'cs',
		'Zobrazují se pouze diskuze sdílené s vámi. Tyto počty nezahrnují ostatní diskuze organizace.'
	],
	[
		'sk',
		'Zobrazujú sa iba diskusie zdieľané s vami. Tieto počty nezahŕňajú ostatné diskusie organizácie.'
	],
	[
		'pl',
		'Wyświetlane są tylko dyskusje udostępnione Tobie. Te liczby nie obejmują pozostałych dyskusji organizacji.'
	],
	[
		'hu',
		'Csak az Önnel megosztott beszélgetések láthatók. Ezek a számok nem tartalmazzák a szervezet többi beszélgetését.'
	],
	[
		'uk',
		'Показано лише обговорення, до яких вам надано доступ. Ці підрахунки не охоплюють інші обговорення організації.'
	]
];
describe('official Paraglide discovery copy in all configured locales', () => {
	it.each(localeDescriptions)(
		'renders %s assigned overview copy without member disclosure',
		async (locale, description) => {
			await setLocale(locale, { reload: false });
			// This ordinary component fixture owns its document, not application SSR locale detection.
			document.documentElement.lang = locale;
			const data = overviewData();
			data.summary = {
				...data.summary,
				conversations: 0,
				openConversations: 0,
				currentConversations: []
			};
			await render(Overview, { data, params, form: null });
			expect(getLocale()).toBe(locale);
			expect(document.documentElement.lang).toBe(locale);
			await expect.element(page.getByText(description)).toBeVisible();
			await expect
				.element(page.getByText(m.organization_workspace_assigned_current()))
				.toBeVisible();
			await expect.element(page.getByText(m.organization_workspace_no_current())).toBeVisible();
			await renderList();
			await expect
				.element(page.getByRole('heading', { name: m.organization_workspace_ambassador_title() }))
				.toBeVisible();
			await expect
				.element(page.getByText(m.organization_workspace_ambassador_description()))
				.toBeVisible();
			await expect
				.element(
					page.getByRole('link', { name: m.organization_admin_summary_members(), exact: true })
				)
				.not.toBeInTheDocument();
			await expect
				.element(
					page.getByRole('link', { name: m.organization_workspace_see_all(), exact: true }).first()
				)
				.toHaveAttribute('href', '/o/example/admin/conversations');
		}
	);
});
