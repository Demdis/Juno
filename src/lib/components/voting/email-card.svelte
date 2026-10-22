<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import { Input } from '$lib/components/ui/input';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction } from './types';

	let {
		prompt,
		label = m.conversation_form_email_label(),
		placeholder = 'name@example.com',
		initialValue = '',
		required = false,
		error,
		name = 'email',
		pending = false,
		disabled = false,
		oncontinue,
		onskip
	}: {
		prompt: string;
		label?: string;
		placeholder?: string;
		initialValue?: string;
		required?: boolean;
		error?: string;
		name?: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: ComponentAction<string | null>;
		onskip?: () => void | Promise<void>;
	} = $props();

	let value = $state(untrack(() => initialValue));
	let localError = $state<string | null>(null);
	const blocked = $derived(disabled || pending);
	const displayedError = $derived(error ?? localError);
	const errorId = $derived(`${name}-error`);

	function submit() {
		const normalized = value.trim();
		if (!normalized && !required) {
			localError = null;
			void oncontinue?.(null);
			return;
		}
		if (normalized.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
			localError = m.conversation_form_email_invalid();
			return;
		}
		localError = null;
		void oncontinue?.(normalized);
	}
</script>

<div
	data-slot="email-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<QuestionCard kind={m.conversation_form_email()} {prompt} {required}>
		<div class="flex flex-col gap-2">
			<label for={name} class="text-sm leading-5 font-bold text-foreground">{label}</label>
			<Input
				id={name}
				{name}
				type="email"
				bind:value
				maxlength={320}
				{placeholder}
				disabled={blocked}
				aria-invalid={Boolean(displayedError)}
				aria-describedby={displayedError ? errorId : undefined}
				oninput={() => (localError = null)}
				class="h-[54px] rounded-[14px] px-3 text-[15px] shadow-none focus-visible:border-success focus-visible:ring-success/30"
			/>
			{#if displayedError}
				<p id={errorId} class="text-xs leading-4 text-destructive" role="alert">
					{displayedError}
				</p>
			{/if}
		</div>
	</QuestionCard>

	<div class="flex flex-wrap items-center justify-center gap-3">
		{#if !required && onskip}
			<VotingActionButton
				action="skip"
				primaryTransition={false}
				color="neutral"
				disabled={blocked}
				onclick={() => void onskip?.()}
			/>
		{/if}
		<VotingActionButton
			action="continue"
			color="green"
			disabled={blocked || (required && !value.trim())}
			onclick={submit}
		/>
	</div>
</div>
