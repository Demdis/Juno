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
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
	aria-busy={pending}
>
	<QuestionCard kind={m.conversation_form_agreement()} {prompt}>
		<div></div>
	</QuestionCard>

	<div
		class="grid w-full grid-cols-3 gap-2 sm:gap-4 [&_button]:w-full [&_button]:px-2 sm:[&_button]:px-6"
	>
		<VotingActionButton
			action="agree"
			color="agree"
			selected={value === 'agree'}
			disabled={blocked}
			onclick={() => choose('agree')}
		/>
		<VotingActionButton
			action="skip"
			color="pass"
			variant="outline"
			selected={value === 'skip'}
			disabled={blocked}
			onclick={() => choose('skip')}
		/>
		<VotingActionButton
			action="disagree"
			color="disagree"
			selected={value === 'disagree'}
			disabled={blocked}
			onclick={() => choose('disagree')}
		/>
	</div>
</div>
