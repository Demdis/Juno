<script lang="ts">
	import { browser } from '$app/environment';
	import type {
		CardSubmission,
		ConversationAnswer,
		ConversationNotice,
		ConversationVotingState,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';
	import { tick } from 'svelte';
	import { fade } from 'svelte/transition';
	import ConversationCardRenderer from './conversation-card-renderer.svelte';
	import ConversationCompletedState from './conversation-completed-state.svelte';
	import ConversationInterruptionDialog from './conversation-interruption-dialog.svelte';

	let {
		state: conversationState = $bindable(),
		disabled = false,
		onsubmit,
		onrefresh,
		onexit,
		onnotice,
		onstatechange
	}: {
		state: ConversationVotingState;
		disabled?: boolean;
		onsubmit: (submission: CardSubmission) => Promise<SubmitConversationCardResult>;
		onrefresh?: () => Promise<ConversationVotingState>;
		onexit?: () => void | Promise<void>;
		onnotice?: (notice: ConversationNotice) => void | Promise<void>;
		onstatechange?: (state: ConversationVotingState) => void | Promise<void>;
	} = $props();

	let pending = $state(false);
	let cardError = $state<string | null>(null);
	let shellError = $state<string | null>(null);

	async function replaceState(next: ConversationVotingState) {
		const animateActionButtons =
			browser &&
			conversationState.status === 'active' &&
			next.status === 'active' &&
			!window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		if (animateActionButtons) {
			const transition = document.startViewTransition(async () => {
				conversationState = next;
				await tick();
			});
			await transition.updateCallbackDone;
		} else {
			conversationState = next;
			await tick();
		}

		await onstatechange?.(next);
	}

	async function submitAnswer(answer: ConversationAnswer) {
		if (pending || disabled || conversationState.status !== 'active') return;

		pending = true;
		cardError = null;
		shellError = null;
		const submission: CardSubmission = {
			submissionId: crypto.randomUUID(),
			cardInstanceId: conversationState.card.cardInstanceId,
			answer
		};

		try {
			const result = await onsubmit(submission);
			await replaceState(result.state);
			cardError = result.validationError?.message ?? null;
			if (result.notice) await onnotice?.(result.notice);
		} catch {
			shellError = 'Your response could not be submitted. Please try again.';
		} finally {
			pending = false;
		}
	}

	async function refreshState() {
		if (pending || !onrefresh) return;
		pending = true;
		shellError = null;
		try {
			await replaceState(await onrefresh());
		} catch {
			shellError = 'The conversation could not be refreshed. Please try again.';
		} finally {
			pending = false;
		}
	}
</script>

<section
	data-slot="conversation-voting-shell"
	class="relative grid w-full grid-cols-1 justify-items-center"
	aria-busy={pending}
>
	{#if conversationState.status === 'active'}
		<div class="col-start-1 row-start-1 w-full max-w-[600px]">
			{#if shellError}
				<p
					class="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
					role="alert"
				>
					{shellError}
				</p>
			{/if}
			{#key conversationState.card.cardInstanceId}
				<ConversationCardRenderer
					card={conversationState.card}
					progress={conversationState.progress}
					clusterResult={conversationState.clusterResult}
					{pending}
					{disabled}
					error={cardError ?? undefined}
					onanswer={submitAnswer}
				/>
			{/key}
		</div>
	{:else if conversationState.status === 'completed'}
		<div
			transition:fade={{ duration: 160 }}
			class="col-start-1 row-start-1 w-full max-w-[600px]"
		>
			<ConversationCompletedState
				title={conversationState.conversation.title}
				progress={conversationState.progress}
				reason={conversationState.reason}
			/>
		</div>
	{:else}
		<ConversationInterruptionDialog
			interruption={conversationState.interruption}
			{pending}
			error={shellError ?? undefined}
			onretry={refreshState}
			{onexit}
		/>
	{/if}
</section>

<style>
	:global(::view-transition-old(root)),
	:global(::view-transition-new(root)) {
		animation: none;
	}

	:global(::view-transition-group(conversation-action-agree)),
	:global(::view-transition-group(conversation-action-disagree)),
	:global(::view-transition-group(conversation-action-skip)),
	:global(::view-transition-group(conversation-action-continue)) {
		animation-duration: 220ms;
		animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
	}
</style>
