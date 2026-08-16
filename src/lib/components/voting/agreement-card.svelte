<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction, VoteValue } from './types';

	let {
		prompt,
		initialValue = null,
		pending = false,
		disabled = false,
		onanswer
	}: {
		prompt: string;
		initialValue?: VoteValue | null;
		pending?: boolean;
		disabled?: boolean;
		onanswer?: ComponentAction<VoteValue>;
	} = $props();

	let value = $state<VoteValue | null>(untrack(() => initialValue));
	const blocked = $derived(disabled || pending);

	function choose(answer: VoteValue) {
		if (blocked) return;
		value = answer;
		void onanswer?.(answer);
	}
</script>

<div
	data-slot="agreement-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<QuestionCard kind={m.conversation_form_agreement()} {prompt}>
		<div></div>
	</QuestionCard>

	<div class="flex flex-wrap items-center justify-center gap-3 sm:gap-10">
		<VotingActionButton
			action="disagree"
			color="red"
			variant="outline"
			selected={value === 'disagree'}
			disabled={blocked}
			onclick={() => choose('disagree')}
		/>
		<VotingActionButton
			action="skip"
			color="neutral"
			variant="ghost"
			selected={value === 'skip'}
			disabled={blocked}
			onclick={() => choose('skip')}
		/>
		<VotingActionButton
			action="agree"
			color="teal"
			variant="outline"
			selected={value === 'agree'}
			disabled={blocked}
			onclick={() => choose('agree')}
		/>
	</div>
</div>
