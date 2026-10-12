<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { buildConversationLink } from '$lib/conversation-link';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const rootHref = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}` as `/o/${string}/admin/conversations/${string}`
	);
	const listHref = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations` as `/o/${string}/admin/conversations`
	);
	const participantPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/c/${encodeURIComponent(data.conversation.slug)}`
	);
	const participantHref = $derived(
		buildConversationLink(participantPath, { sourceSlug: data.ambassadorSource?.slug })
	);
	const publicReportHref = $derived(`${participantPath}/report`);
	const publicReportAvailable = $derived(
		data.conversation.accessMode !== 'private' &&
			(data.conversation.status === 'open' || data.conversation.status === 'closed')
	);
	const navigation = $derived([
		...(data.conversationPermissions.canViewAmbassadorOverview
			? [
					{
						label: m.conversation_ambassador_nav_overview(),
						href: `${rootHref}/ambassador`,
						exact: true
					}
				]
			: []),
		...(data.conversationPermissions.canReadAll
			? [
					{
						label: m.organization_admin_conversation_navigation_overview(),
						href: rootHref,
						exact: true
					},
					{
						label: m.organization_admin_conversation_navigation_statements(),
						href: `${rootHref}/statements`,
						exact: false
					},
					{
						label: m.organization_admin_conversation_navigation_flow(),
						href: `${rootHref}/flow`,
						exact: false
					}
				]
			: []),
		...(data.conversationPermissions.canReadParticipantData
			? [
					{
						label: m.organization_admin_conversation_navigation_answers(),
						href: `${rootHref}/answers`,
						exact: false
					}
				]
			: []),
		...(data.conversationPermissions.canUpdate
			? [
					{
						label: m.organization_admin_conversation_navigation_settings(),
						href: `${rootHref}/settings`,
						exact: true
					}
				]
			: []),
		...(data.conversationPermissions.canPublish
			? [
					{
						label: m.conversation_embed_navigation_distribution(),
						href: `${rootHref}/settings/distribution`,
						exact: false
					}
				]
			: []),
		...(data.conversationPermissions.canReadReport
			? [
					{
						label: m.conversation_admin_analysis_navigation(),
						href: `${rootHref}/report`,
						exact: false
					},
					{
						label: m.conversation_admin_reports_navigation(),
						href: `${rootHref}/reports`,
						exact: false
					}
				]
			: []),
		...(data.conversationPermissions.canManageAccess
			? [
					{
						label: m.organization_admin_conversation_navigation_access(),
						href: `${rootHref}/access`,
						exact: false
					}
				]
			: []),
		...(data.conversationPermissions.canManageAmbassadorAssignments
			? [
					{
						label: m.conversation_ambassador_nav_manage(),
						href: `${rootHref}/ambassadors`,
						exact: true
					}
				]
			: [])
	] as Array<{
		label: string;
		href:
			| `/o/${string}/admin/conversations/${string}`
			| `/o/${string}/admin/conversations/${string}/${string}`;
		exact: boolean;
	}>);
	// The tab strip scrolls horizontally on narrow screens; keep the current tab visible after
	// navigating to a section whose tab starts off-screen (e.g. Settings or Access).
	const revealActiveTab = (tab: HTMLElement) => {
		const strip = tab.parentElement;
		if (!strip || strip.scrollWidth <= strip.clientWidth) return;
		const tabStart = tab.offsetLeft - strip.offsetLeft;
		const tabEnd = tabStart + tab.offsetWidth;
		if (tabStart < strip.scrollLeft || tabEnd > strip.scrollLeft + strip.clientWidth) {
			strip.scrollLeft = tabStart - (strip.clientWidth - tab.offsetWidth) / 2;
		}
	};
	const statusLabel = (status: string) =>
		status === 'draft'
			? m.organization_admin_status_draft()
			: status === 'open'
				? m.organization_admin_status_open()
				: status === 'closed'
					? m.organization_admin_status_closed()
					: m.organization_admin_status_archived();
	const statusVariant = (status: string): BadgeVariant =>
		status === 'open' ? 'default' : status === 'draft' ? 'secondary' : 'outline';
	const languageName = (language: string) => {
		try {
			return new Intl.DisplayNames([getLocale()], { type: 'language' }).of(language) ?? language;
		} catch {
			return language.toUpperCase();
		}
	};
</script>

<svelte:head>
	<title>{data.conversation.title} · {data.organization.name} · Juno</title>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<a
		href={resolve(listHref)}
		class="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
	>
		<ArrowLeftIcon class="size-4" />
		{m.organization_admin_conversation_back()}
	</a>

	<header class="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
		<div class="min-w-0">
			<div class="flex flex-wrap items-center gap-2">
				<Badge variant={statusVariant(data.conversation.status)} class="capitalize">
					{statusLabel(data.conversation.status)}
				</Badge>
				<span class="text-sm text-muted-foreground">
					{languageName(data.conversation.defaultLanguage)}
				</span>
			</div>
			<h1 class="mt-2 text-3xl font-semibold tracking-tight">{data.conversation.title}</h1>
			{#if data.conversation.description}
				<p class="mt-2 max-w-3xl whitespace-pre-wrap text-sm text-muted-foreground">
					{data.conversation.description}
				</p>
			{/if}
		</div>
		<div class="flex flex-wrap items-center gap-2">
			{#if publicReportAvailable}
				<Button href={publicReportHref} variant="outline">
					{m.conversation_report_view_public()}
					<ExternalLinkIcon data-icon="inline-end" />
				</Button>
			{/if}
			<Button href={participantHref} variant="outline">
				{m.organization_admin_conversation_preview()}
				<ExternalLinkIcon data-icon="inline-end" />
			</Button>
		</div>
	</header>

	<!-- On phones the tab strip bleeds to the screen edges so it reads as horizontally scrollable. -->
	<nav
		class="-mx-4 mt-8 flex gap-5 overflow-x-auto overscroll-x-contain border-b px-4 [scrollbar-width:none] sm:mx-0 sm:gap-6 sm:px-0 [&::-webkit-scrollbar]:hidden"
		aria-label={m.organization_admin_conversation_navigation_label()}
	>
		{#each navigation as item (item.href)}
			{@const active = item.exact
				? page.url.pathname === item.href
				: page.url.pathname === item.href || page.url.pathname.startsWith(`${item.href}/`)}
			<a
				href={resolve(item.href)}
				aria-current={active ? 'page' : undefined}
				{@attach active ? revealActiveTab : undefined}
				class="shrink-0 rounded-t-sm border-b-2 pt-1 pb-3 text-sm font-medium whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset {active
					? 'border-foreground text-foreground'
					: 'border-transparent text-muted-foreground hover:text-foreground'}"
			>
				{item.label}
			</a>
		{/each}
	</nav>

	{@render children()}
</div>
