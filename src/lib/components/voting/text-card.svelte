<script lang="ts">
	import { MarkdownRenderer } from '$lib/components/markdown';
	import * as m from '$lib/paraglide/messages';
	import VotingActionButton from './voting-action-button.svelte';

	let {
		title,
		body,
		pending = false,
		disabled = false,
		oncontinue
	}: {
		title: string;
		body: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: () => void | Promise<void>;
	} = $props();

	const blocked = $derived(pending || disabled);
</script>

<div
	data-slot="text-card"
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
	aria-busy={pending}
>
	<article class="w-full rounded-bubble-inner rounded-bl-none bg-card">
		<div class="flex flex-col gap-5 px-5 py-6 sm:px-10 sm:py-9">
			<p class="font-serif text-lg text-muted-foreground">
				{m.conversation_card_information()}
			</p>
			<h2
				class="font-heading text-[1.5rem] leading-[1.2] font-bold tracking-[-0.015em] text-balance text-foreground sm:text-[2rem]"
			>
				{title}
			</h2>
			<MarkdownRenderer markdown={body} class="text-lg leading-relaxed text-foreground" />
		</div>
	</article>

	<VotingActionButton
		action="continue"
		color="green"
		disabled={blocked}
		onclick={() => void oncontinue?.()}
	/>
</div>
