<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Ambassador overview · {data.conversationTitle} · Juno</title>
</svelte:head>

<section class="mx-auto max-w-2xl px-4 py-16">
	<Card.Root>
		<Card.Header>
			<Card.Title>Ambassador overview</Card.Title>
			<Card.Description>
				{data.organizationName} · {data.conversationTitle}
			</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-3">
			<div>
				<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">My source</p>
				<p class="font-medium">{data.source.name}</p>
				<code class="text-xs text-muted-foreground">{data.source.slug}</code>
			</div>
			<p class="text-sm text-muted-foreground">
				Conversation totals and a fixed-source link builder will appear here next.
			</p>
		</Card.Content>
	</Card.Root>
</section>
