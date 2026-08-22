<script lang="ts">
	import ConversationLinkBuilder from '$lib/components/conversation-link-builder.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { getLocale } from '$lib/paraglide/runtime';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const formatNumber = (value: number) => new Intl.NumberFormat(getLocale()).format(value);
	const conversationParticipantPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/c/${encodeURIComponent(data.conversation.slug)}`
	);
	const publicReportAvailable = $derived(
		data.conversation.accessMode !== 'private' &&
			(data.conversation.status === 'open' || data.conversation.status === 'closed')
	);
	const groups = $derived([
		{ title: 'Overall conversation', metrics: data.metrics.overall },
		{ title: 'My source', metrics: data.metrics.source }
	]);
</script>

<div class="mt-8 max-w-4xl space-y-6">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Ambassador overview</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">Share this conversation</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			See overall activity and the people who arrived through your source. Your source is fixed on
			the link you copy.
		</p>
	</header>

	<div class="grid gap-4 md:grid-cols-2">
		{#each groups as group (group.title)}
			<Card.Root>
				<Card.Header>
					<Card.Title>{group.title}</Card.Title>
				</Card.Header>
				<Card.Content class="grid grid-cols-3 gap-3">
					<div>
						<p class="text-xs text-muted-foreground">Participants</p>
						<p class="text-2xl font-semibold tabular-nums">
							{formatNumber(group.metrics.participants)}
						</p>
					</div>
					<div>
						<p class="text-xs text-muted-foreground">Valid votes</p>
						<p class="text-2xl font-semibold tabular-nums">
							{formatNumber(group.metrics.validVotes)}
						</p>
					</div>
					<div>
						<p class="text-xs text-muted-foreground">Statements</p>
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
			<Card.Title>Your invitation link</Card.Title>
			<Card.Description>
				Source {data.source.name} is included automatically. Channel is optional.
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<ConversationLinkBuilder
				basePath={conversationParticipantPath}
				mode={{ kind: 'fixed', source: data.source }}
			/>
			{#if publicReportAvailable}
				<Button class="mt-4" href={`${conversationParticipantPath}/report`} variant="outline">
					View public report
					<ExternalLinkIcon data-icon="inline-end" />
				</Button>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
