<script lang="ts">
	import { resolve } from '$app/paths';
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
	let selectedStatus = $state<'all' | 'draft' | 'open' | 'closed' | 'archived'>('all');

	const statuses = $derived([
		{
			value: 'all' as const,
			label: m.organization_admin_status_all(),
			count: data.conversations.length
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
			count: data.conversations.filter((conversation) => conversation.status === status).length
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
					class="rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
					onclick={() => (selectedStatus = status.value)}
				>
					{status.label}
					{status.count}
				</button>
			{/each}
		</div>
	</div>

	<div class="mt-5 overflow-hidden rounded-xl border bg-background shadow-sm">
		<Table.Root class="min-w-[52rem]">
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
					{@const conversationHref =
						`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(conversation.slug)}` as `/o/${string}/admin/conversations/${string}`}
					<Table.Row>
						<Table.Cell>
							<a
								href={resolve(conversationHref)}
								class="font-medium hover:underline focus-visible:underline"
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
							{data.conversations.length === 0
								? data.permissions.canReadWorkspace
									? m.organization_admin_no_conversations()
									: m.organization_admin_no_shared_conversations()
								: m.organization_admin_no_matching_conversations()}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</div>
