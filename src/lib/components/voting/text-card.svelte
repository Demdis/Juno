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
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<article
		class="w-full rounded-[28px] border border-border bg-card shadow-[0_18px_45px_#00000014]"
	>
		<div class="flex flex-col gap-4 px-5 pt-[30px] pb-7 sm:px-[34px]">
			<p class="text-xs leading-3 font-bold tracking-[0.12em] text-muted-foreground uppercase">
				{m.conversation_card_information()}
			</p>
			<h2
				class="font-heading text-[26px] leading-[34px] font-semibold tracking-[-0.008em] text-foreground"
			>
				{title}
			</h2>
			<MarkdownRenderer markdown={body} class="text-[15px] leading-6 text-muted-foreground" />
		</div>
	</article>

	<VotingActionButton
		action="continue"
		color="green"
		disabled={blocked}
		onclick={() => void oncontinue?.()}
	/>
</div>
