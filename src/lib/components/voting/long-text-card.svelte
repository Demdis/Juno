<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import { Textarea } from '$lib/components/ui/textarea';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction } from './types';

	let {
		prompt,
		label,
		placeholder = m.conversation_form_long_placeholder(),
		hint,
		initialValue = '',
		maxLength = 600,
		required = true,
		error,
		name = 'long-text',
		pending = false,
		disabled = false,
		oncontinue,
		onskip
	}: {
		prompt: string;
		label: string;
		placeholder?: string;
		hint?: string;
		initialValue?: string;
		maxLength?: number;
		required?: boolean;
		error?: string;
		name?: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: ComponentAction<string | null>;
		onskip?: () => void | Promise<void>;
	} = $props();

	let value = $state(untrack(() => initialValue));
	const blocked = $derived(disabled || pending);
	const hintId = $derived(`${name}-hint`);
	const errorId = $derived(`${name}-error`);
	const describedBy = $derived(error ? errorId : hint ? hintId : undefined);
</script>

<div
	data-slot="long-text-card"
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
	aria-busy={pending}
>
	<QuestionCard kind={m.conversation_form_long_answer()} {prompt} {required}>
		<div class="flex flex-col gap-2">
			<label for={name} class="px-6 text-base font-semibold text-foreground">{label}</label>
			<Textarea
				id={name}
				{name}
				bind:value
				{placeholder}
				maxlength={maxLength}
				disabled={blocked}
				aria-invalid={Boolean(error)}
				aria-describedby={describedBy}
				class="h-40 resize-none rounded-[1.75rem] border-juno-purple bg-white px-6 py-4 text-lg leading-relaxed shadow-none focus-visible:border-juno-purple-ink md:text-lg"
			/>
			<div class="flex justify-between gap-4 px-6 text-sm text-muted-foreground">
				{#if error}
					<p id={errorId} class="text-destructive" role="alert">{error}</p>
				{:else}
					<p id={hintId}>{hint}</p>
				{/if}
				<span class="ml-auto shrink-0">{value.length} / {maxLength}</span>
			</div>
		</div>
	</QuestionCard>

	<div class="grid auto-cols-fr grid-flow-col gap-2 sm:gap-4 [&>*]:w-full [&>*]:px-3 sm:[&>*]:px-6">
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
			onclick={() => void oncontinue?.(value.trim() ? value : null)}
		/>
	</div>
</div>
