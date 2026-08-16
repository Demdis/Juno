<script lang="ts">
	import type { ConversationProgress } from '$lib/conversation-voting/contracts';
	import * as m from '$lib/paraglide/messages';
	import CheckIcon from '@lucide/svelte/icons/check';

	let {
		title,
		progress,
		reason
	}: {
		title: string;
		progress: ConversationProgress;
		reason: 'answered-all' | 'conversation-closed' | 'no-cards-available';
	} = $props();

	const message = $derived(
		reason === 'conversation-closed'
			? m.conversation_completed_closed()
			: reason === 'no-cards-available'
				? m.conversation_completed_empty()
				: m.conversation_completed_answered_all()
	);
	const responseCount = $derived(
		progress.completed === 1
			? m.conversation_completed_response_one()
			: m.conversation_completed_response_many({ count: progress.completed })
	);
</script>

<section
	data-slot="conversation-completed-state"
	class="w-full max-w-[600px] rounded-[28px] border bg-background px-6 py-10 text-center shadow-[0_18px_45px_#00000014] sm:px-10"
	aria-labelledby="conversation-completed-title"
>
	<div class="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-primary">
		<CheckIcon class="size-7 stroke-[2.5] text-primary-foreground" />
	</div>
	<p class="mb-2 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">{title}</p>
	<h2 id="conversation-completed-title" class="text-2xl font-semibold">
		{m.conversation_completed_title()}
	</h2>
	<p class="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">{message}</p>
	<p class="mt-6 text-sm font-medium">{responseCount}</p>
</section>
