<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import ConversationLinkBuilder from '$lib/components/conversation-link-builder.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import { toast } from 'svelte-sonner';
	import type { PageProps } from './$types';
	import { createOwnReport } from './ambassador.remote';

	let { data }: PageProps = $props();
	const formatNumber = (value: number) => new Intl.NumberFormat(getLocale()).format(value);
	const conversationParticipantPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/c/${encodeURIComponent(data.conversation.slug)}`
	);
	const publicReportAvailable = $derived(
		data.conversation.accessMode !== 'private' &&
			(data.conversation.status === 'open' || data.conversation.status === 'closed')
	);
	let creatingReport = $state(false);

	async function createReport() {
		if (creatingReport) return;
		creatingReport = true;
		try {
			await createOwnReport({
				organizationSlug: data.organization.slug,
				conversationSlug: data.conversation.slug
			});
			await invalidateAll();
		} catch {
			toast.error(m.conversation_ambassador_report_create_error());
		} finally {
			creatingReport = false;
		}
	}

	async function copyReportLink(path: string) {
		try {
			await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
			toast.success(m.conversation_ambassador_report_copied());
		} catch {
			toast.error(m.conversation_ambassador_report_copy_error());
		}
	}

	const groups = $derived([
		{
			title: m.conversation_ambassador_overview_overall(),
			metrics: data.metrics.overall,
			own: false
		},
		{
			title: m.conversation_ambassador_overview_my_source(),
			metrics: data.metrics.source,
			own: true
		}
	]);
</script>

<svelte:head>
	<title
		>{m.conversation_ambassador_overview_meta_title({
			conversation: data.conversation.title
		})}</title
	>
</svelte:head>

<div class="mt-8 max-w-4xl space-y-6">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.conversation_ambassador_overview_eyebrow()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.conversation_ambassador_overview_title()}
		</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			{m.conversation_ambassador_overview_description()}
		</p>
	</header>

	<div class="grid gap-4 md:grid-cols-2">
		{#each groups as group (group.title)}
			<Card.Root>
				<Card.Header>
					<Card.Title>{group.title}</Card.Title>
					{#if group.own}
						<Card.Description>{data.source.name}</Card.Description>
					{/if}
				</Card.Header>
				<Card.Content class="grid grid-cols-3 gap-3">
					<div>
						<p class="text-xs text-muted-foreground">
							{m.conversation_ambassador_metric_participants()}
						</p>
						<p class="text-2xl font-semibold tabular-nums">
							{formatNumber(group.metrics.participants)}
						</p>
					</div>
					<div>
						<p class="text-xs text-muted-foreground">{m.conversation_ambassador_metric_votes()}</p>
						<p class="text-2xl font-semibold tabular-nums">
							{formatNumber(group.metrics.validVotes)}
						</p>
					</div>
					<div>
						<p class="text-xs text-muted-foreground">
							{m.conversation_ambassador_metric_statements()}
						</p>
						<p class="text-2xl font-semibold tabular-nums">
							{formatNumber(group.metrics.participantStatements)}
						</p>
					</div>
				</Card.Content>
			</Card.Root>
		{/each}
	</div>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.conversation_ambassador_report_title()}</Card.Title>
			<Card.Description>
				{m.conversation_ambassador_report_description({ name: data.source.name })}
			</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-wrap items-center gap-3">
			{#if data.ownReport}
				<p class="w-full text-sm text-muted-foreground" role="status">
					{data.ownReport.ready
						? m.conversation_ambassador_report_live()
						: m.conversation_ambassador_report_preparing()}
				</p>
				<Button href={data.ownReport.path} target="_blank" rel="noopener">
					{m.conversation_ambassador_report_open()}
					<ExternalLinkIcon data-icon="inline-end" />
				</Button>
				<Button variant="outline" onclick={() => copyReportLink(data.ownReport!.path)}>
					{m.conversation_ambassador_report_copy()}
				</Button>
			{:else}
				<Button onclick={createReport} disabled={creatingReport}>
					{m.conversation_ambassador_report_create()}
				</Button>
			{/if}
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.conversation_ambassador_distribution_title()}</Card.Title>
			<Card.Description>
				{m.conversation_ambassador_link_description({ name: data.source.name })}
			</Card.Description>
		</Card.Header>
		<Card.Content>
			{#if data.source.status === 'active'}
				<p class="mb-4 text-sm text-muted-foreground">
					{m.conversation_ambassador_distribution_channel_hint()}
				</p>
				<ConversationLinkBuilder
					basePath={conversationParticipantPath}
					mode={{ kind: 'fixed', source: data.source }}
				/>
			{:else}
				<p class="text-sm text-muted-foreground" role="status">
					{m.conversation_ambassador_distribution_source_disabled()}
				</p>
			{/if}
			{#if publicReportAvailable}
				<Button class="mt-4" href={`${conversationParticipantPath}/report`} variant="outline">
					{m.conversation_ambassador_distribution_overall_report()}
					<ExternalLinkIcon data-icon="inline-end" />
				</Button>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
