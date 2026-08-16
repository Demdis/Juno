<script lang="ts">
	import { base } from '$app/paths';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import MessagesSquareIcon from '@lucide/svelte/icons/messages-square';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const conversationsHref = $derived(
		`${base}/o/${encodeURIComponent(data.organization.slug)}/admin/conversations`
	);
	const summaryCards = $derived([
		{ label: m.organization_admin_summary_conversations(), value: data.summary.conversations },
		{ label: m.organization_admin_summary_open(), value: data.summary.openConversations },
		{ label: m.organization_admin_summary_drafts(), value: data.summary.draftConversations },
		{ label: m.organization_admin_summary_members(), value: data.summary.members }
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
				{m.organization_admin_overview_description({ organization: data.organization.name })}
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
					<Card.Description>{summary.label}</Card.Description>
				</Card.Header>
				<Card.Content>
					<p class="text-3xl font-semibold tabular-nums">{summary.value}</p>
				</Card.Content>
			</Card.Root>
		{/each}
	</section>

	<Card.Root class="mt-8">
		<Card.Header>
			<div class="flex size-10 items-center justify-center rounded-lg bg-muted">
				<MessagesSquareIcon class="size-5" />
			</div>
			<Card.Title class="mt-2">{m.organization_admin_summary_conversations()}</Card.Title>
			<Card.Description>
				{m.organization_admin_overview_card_description()}
			</Card.Description>
		</Card.Header>
		<Card.Footer>
			<Button href={conversationsHref}>{m.organization_admin_view_conversations()}</Button>
		</Card.Footer>
	</Card.Root>
</div>
