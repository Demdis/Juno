<script lang="ts">
	import { base, resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import MessagesSquareIcon from '@lucide/svelte/icons/messages-square';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const conversationsHref = $derived(
		`${base}/o/${encodeURIComponent(data.organization.slug)}/admin/conversations`
	);
	const conversationsRoute = $derived(
		`/o/${data.organization.slug}/admin/conversations` as `/o/${string}/admin/conversations`
	);
	const createConversationHref = $derived(`${conversationsHref}/new`);
	const summaryCards = $derived([
		{
			label: m.organization_admin_summary_conversations(),
			value: data.summary.conversations,
			href: resolve(conversationsRoute)
		},
		{
			label: m.organization_admin_summary_open(),
			value: data.summary.openConversations,
			href: `${resolve(conversationsRoute)}?status=open`
		},
		{
			label: m.organization_admin_summary_drafts(),
			value: data.summary.draftConversations,
			href: `${resolve(conversationsRoute)}?status=draft`
		},
		...(data.summary.members === null
			? []
			: [
					{
						label: m.organization_admin_summary_members(),
						value: data.summary.members,
						href: resolve(`/o/${data.organization.slug}/admin/members`)
					}
				])
	]);
</script>

<svelte:head>
	<title
		>{m.organization_admin_meta_title({
			section: m.organization_admin_overview_title(),
			organization: data.organization.name
		})}</title
	>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">
				{m.organization_admin_chrome_description()}
			</p>
			<h1 class="mt-1 text-3xl font-semibold tracking-tight">
				{m.organization_admin_overview_title()}
			</h1>
			<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
				{data.summary.scope === 'assigned'
					? m.organization_workspace_assigned_description()
					: m.organization_admin_overview_description({ organization: data.organization.name })}
			</p>
		</div>
		<p class="text-sm text-muted-foreground">
			{m.organization_admin_signed_in_as({ role: data.membership.role })}
		</p>
	</header>

	<section
		class="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
		aria-label={m.organization_admin_summary_label()}
	>
		{#each summaryCards as summary (summary.label)}
			<Card.Root>
				<Card.Header class="pb-2">
					<Card.Description>
						<!-- Summary hrefs are built with resolve() above, including status filters. -->
						<!-- eslint-disable svelte/no-navigation-without-resolve -->
						<a
							href={summary.href}
							class="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-ring"
							>{summary.label}</a
						>
						<!-- eslint-enable svelte/no-navigation-without-resolve -->
					</Card.Description>
				</Card.Header>
				<Card.Content>
					<p class="text-3xl font-semibold tabular-nums">{summary.value}</p>
				</Card.Content>
			</Card.Root>
		{/each}
	</section>

	<Card.Root class="mt-8">
		<Card.Header class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
			<div class="flex items-start gap-3">
				<div class="flex size-10 items-center justify-center rounded-lg bg-muted">
					<MessagesSquareIcon class="size-5" />
				</div>
				<div>
					<Card.Title>{m.organization_admin_summary_conversations()}</Card.Title>
					<Card.Description class="mt-1">
						{data.summary.scope === 'assigned'
							? m.organization_workspace_assigned_current()
							: m.organization_admin_overview_card_description()}
					</Card.Description>
				</div>
			</div>
			<div class="flex flex-wrap gap-2">
				{#if data.permissions.canCreateConversation}
					<Button href={createConversationHref} size="sm"
						>{m.organization_admin_create_conversation()}</Button
					>
				{/if}
				<Button href={conversationsHref} size="sm" variant="outline"
					>{m.organization_workspace_see_all()}</Button
				>
			</div>
		</Card.Header>
		<Card.Content>
			{#if data.summary.currentConversations.length > 0}
				<ul class="divide-y rounded-xl border">
					{#each data.summary.currentConversations as conversation (conversation.id)}
						<li>
							<a
								href={resolve(
									`${conversationsHref}/${encodeURIComponent(conversation.slug)}` as `/o/${string}/admin/conversations/${string}`
								)}
								class="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
							>
								<span class="min-w-0">
									<span class="block truncate font-medium">{conversation.title}</span>
								</span>
								<Badge variant={conversation.status === 'open' ? 'default' : 'secondary'}>
									{conversation.status === 'open'
										? m.organization_admin_status_open()
										: m.organization_admin_status_draft()}
								</Badge>
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<p
					class="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground"
				>
					{m.organization_workspace_no_current()}
				</p>
			{/if}
		</Card.Content>
		<Card.Footer>
			<Button href={conversationsHref} size="sm" variant="outline"
				>{m.organization_workspace_see_all()}</Button
			>
		</Card.Footer>
	</Card.Root>
</div>
