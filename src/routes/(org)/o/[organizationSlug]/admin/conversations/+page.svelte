<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Table from '$lib/components/ui/table';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import SearchIcon from '@lucide/svelte/icons/search';
	import { Debounced } from 'runed';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let query = $state('');
	const debouncedQuery = new Debounced(() => query, 300);
	type StatusFilter = 'all' | 'draft' | 'open' | 'closed' | 'archived';
	const requestedStatus = page.url.searchParams.get('status');
	// Overview summary links open the list already filtered; the filter stays local afterwards.
	let selectedStatus = $state<StatusFilter>(
		(['draft', 'open', 'closed', 'archived'] as const).find(
			(status) => status === requestedStatus
		) ?? 'all'
	);

	const allConversations = $derived([...data.conversations, ...data.assignedConversations]);
	const assignedConversations = $derived(
		data.assignedConversations.filter(
			(conversation) =>
				(selectedStatus === 'all' || conversation.status === selectedStatus) &&
				(!debouncedQuery.current.trim() ||
					conversation.title
						.toLocaleLowerCase()
						.includes(debouncedQuery.current.trim().toLocaleLowerCase()))
		)
	);
	const statuses = $derived([
		{
			value: 'all' as const,
			label: m.organization_admin_status_all(),
			count: allConversations.length
		},
		...(['draft', 'open', 'closed', 'archived'] as const).map((status) => ({
			value: status,
			label:
				status === 'draft'
					? m.organization_admin_status_draft()
					: status === 'open'
						? m.organization_admin_status_open()
						: status === 'closed'
							? m.organization_admin_status_closed()
							: m.organization_admin_status_archived(),
			count: allConversations.filter((conversation) => conversation.status === status).length
		}))
	]);
	const filteredConversations = $derived.by(() => {
		const normalizedQuery = debouncedQuery.current.trim().toLocaleLowerCase();
		return data.conversations.filter(
			(conversation) =>
				(selectedStatus === 'all' || conversation.status === selectedStatus) &&
				(!normalizedQuery ||
					conversation.title.toLocaleLowerCase().includes(normalizedQuery) ||
					conversation.description?.toLocaleLowerCase().includes(normalizedQuery))
		);
	});

	const statusLabel = (status: string) =>
		status === 'draft'
			? m.organization_admin_status_draft()
			: status === 'open'
				? m.organization_admin_status_open()
				: status === 'closed'
					? m.organization_admin_status_closed()
					: m.organization_admin_status_archived();

	const statusVariant = (status: string): BadgeVariant => {
		switch (status) {
			case 'open':
				return 'default';
			case 'draft':
				return 'secondary';
			default:
				return 'outline';
		}
	};
	const languageName = (language: string) => {
		try {
			return new Intl.DisplayNames([getLocale()], { type: 'language' }).of(language) ?? language;
		} catch {
			return language.toUpperCase();
		}
	};
	const conversationHref = (slug: string) =>
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(slug)}` as `/o/${string}/admin/conversations/${string}`;
	const formatNumber = (value: number) => new Intl.NumberFormat(getLocale()).format(value);
	const formatUpdatedAt = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(new Date(value));
</script>

<svelte:head>
	<title
		>{m.organization_admin_meta_title({
			section: m.organization_admin_summary_conversations(),
			organization: data.organization.name
		})}</title
	>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">
				{m.organization_admin_chrome_description()}
			</p>
			<h1 class="mt-1 text-3xl font-semibold tracking-tight">
				{m.organization_admin_summary_conversations()}
			</h1>
			<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
				{data.permissions.canReadWorkspace
					? m.organization_admin_conversations_description({ organization: data.organization.name })
					: m.organization_admin_conversations_shared_description()}
			</p>
		</div>
		{#if data.permissions.canCreateConversation}
			<Button href={`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/new`}>
				{m.organization_admin_create_conversation()}
			</Button>
		{/if}
	</header>

	<div class="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center">
		<label class="relative block min-w-0 flex-1">
			<span class="sr-only">{m.organization_admin_search_conversations()}</span>
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
			/>
			<Input
				class="pl-9"
				type="search"
				placeholder={m.organization_admin_search_conversations_placeholder()}
				bind:value={query}
			/>
		</label>
		<div class="flex flex-wrap gap-2" aria-label={m.organization_admin_filter_conversations()}>
			{#each statuses as status (status.value)}
				<button
					type="button"
					aria-pressed={selectedStatus === status.value}
					class="inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
					onclick={() => (selectedStatus = status.value)}
				>
					{status.label}
					{status.count}
				</button>
			{/each}
		</div>
	</div>

	{#snippet emptyMessage()}
		{data.conversations.length === 0
			? data.permissions.canReadWorkspace
				? m.organization_admin_no_conversations()
				: m.organization_admin_no_shared_conversations()
			: m.organization_admin_no_matching_conversations()}
	{/snippet}

	{#if assignedConversations.length}
		<section class="mt-5" aria-labelledby="ambassador-conversations-title">
			<h2 id="ambassador-conversations-title" class="font-semibold">
				{m.organization_workspace_ambassador_title()}
			</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				{m.organization_workspace_ambassador_description()}
			</p>
			<ul class="mt-3 divide-y overflow-hidden rounded-xl border bg-background">
				{#each assignedConversations as conversation (conversation.id)}
					<li>
						<a
							href={resolve(
								`/o/${encodeURIComponent(data.organization.slug)}${conversation.destination}` as `/o/${string}/admin/conversations/${string}/ambassador`
							)}
							class="flex items-center justify-between gap-3 px-4 py-4 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring"
						>
							<span class="min-w-0 truncate font-medium">{conversation.title}</span>
							<Badge variant={statusVariant(conversation.status)}
								>{statusLabel(conversation.status)}</Badge
							>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if !assignedConversations.length && !filteredConversations.length && data.assignedConversations.length}
		<p class="mt-5 rounded-xl border p-10 text-center text-sm text-muted-foreground">
			{m.organization_admin_no_matching_conversations()}
		</p>
	{/if}

	{#if data.conversations.length || !data.assignedConversations.length}
		<!-- Phone layout: stacked rows keep the title, status, and counts readable without a sideways scroll. -->
		<ul
			class="mt-5 divide-y overflow-hidden rounded-xl border bg-background shadow-sm md:hidden"
			aria-label={m.organization_admin_summary_conversations()}
		>
			{#each filteredConversations as conversation (conversation.id)}
				<li>
					<a
						href={resolve(conversationHref(conversation.slug))}
						class="block px-4 py-3.5 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
					>
						<span class="line-clamp-2 font-medium break-words">{conversation.title}</span>
						<span
							class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground"
						>
							<Badge variant={statusVariant(conversation.status)} class="capitalize">
								{statusLabel(conversation.status)}
							</Badge>
							<span>{languageName(conversation.defaultLanguage)}</span>
						</span>
						<span class="mt-1.5 block text-sm text-muted-foreground">
							<span class="font-medium text-foreground tabular-nums"
								>{formatNumber(conversation.statementCount)}</span
							>
							{m.organization_admin_conversation_row_statements({
								count: conversation.statementCount
							})}
							{m.organization_admin_pending_count({
								count: formatNumber(conversation.pendingStatementCount)
							})}
							·
							<span class="font-medium text-foreground tabular-nums"
								>{formatNumber(conversation.voteCount)}</span
							>
							{m.organization_admin_conversation_row_votes({ count: conversation.voteCount })} ·
							<time datetime={conversation.updatedAt}
								>{formatUpdatedAt(conversation.updatedAt)}</time
							>
						</span>
					</a>
				</li>
			{:else}
				<li class="px-4 py-10 text-center text-sm text-muted-foreground">
					{@render emptyMessage()}
				</li>
			{/each}
		</ul>

		<div class="mt-5 hidden overflow-hidden rounded-xl border bg-background shadow-sm md:block">
			<Table.Root class="min-w-[44rem]">
				<Table.Header class="bg-muted/50">
					<Table.Row>
						<Table.Head class="w-[44%]">{m.organization_admin_table_conversation()}</Table.Head>
						<Table.Head>{m.organization_admin_table_status()}</Table.Head>
						<Table.Head>{m.organization_admin_table_statements()}</Table.Head>
						<Table.Head>{m.organization_admin_table_votes_updated()}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each filteredConversations as conversation (conversation.id)}
						<!-- The title link stretches over the row so the whole row opens the admin overview. -->
						<Table.Row class="relative cursor-pointer">
							<Table.Cell class="whitespace-normal">
								<a
									href={resolve(conversationHref(conversation.slug))}
									class="font-medium after:absolute after:inset-0 hover:underline focus-visible:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
								>
									{conversation.title}
								</a>
								<p class="mt-1 text-sm text-muted-foreground">
									{languageName(conversation.defaultLanguage)}
								</p>
							</Table.Cell>
							<Table.Cell>
								<Badge variant={statusVariant(conversation.status)} class="capitalize">
									{statusLabel(conversation.status)}
								</Badge>
							</Table.Cell>
							<Table.Cell>
								<span class="font-medium tabular-nums"
									>{formatNumber(conversation.statementCount)}</span
								>
								<span class="text-muted-foreground">
									{m.organization_admin_pending_count({
										count: formatNumber(conversation.pendingStatementCount)
									})}
								</span>
							</Table.Cell>
							<Table.Cell>
								<span class="font-medium tabular-nums">{formatNumber(conversation.voteCount)}</span>
								<span class="text-muted-foreground">
									· <time datetime={conversation.updatedAt}
										>{formatUpdatedAt(conversation.updatedAt)}</time
									>
								</span>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={4} class="h-28 text-center text-muted-foreground">
								{@render emptyMessage()}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	{/if}
</div>
