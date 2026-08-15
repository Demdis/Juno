<script lang="ts">
	import { untrack } from 'svelte';
	import { ConversationVotingShell } from '$lib/components/voting';
	import type {
		CardSubmission,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';
	import { submitConversationCard } from './conversation.remote';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let conversationState = $state(untrack(() => data.state));

	async function submit(submission: CardSubmission): Promise<SubmitConversationCardResult> {
		return submitConversationCard({
			organizationSlug: data.organization.slug,
			conversationSlug: data.conversation.slug,
			...submission
		});
	}
</script>

<svelte:head>
	<title>{data.conversation.title} · {data.organization.name}</title>
	{#if data.conversation.description}
		<meta name="description" content={data.conversation.description} />
	{/if}
</svelte:head>

<div class="min-h-screen bg-[#f7f7f5] text-foreground">
	<main class="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-10 sm:px-8 sm:py-16">
		<div class="mb-8 w-full max-w-[600px] text-center">
			<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">{data.conversation.title}</h1>
			{#if data.conversation.description}
				<p class="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
					{data.conversation.description}
				</p>
			{/if}
		</div>

		<ConversationVotingShell bind:state={conversationState} onsubmit={submit} />
	</main>
</div>
