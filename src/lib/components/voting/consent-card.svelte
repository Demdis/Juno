<script lang="ts">
	import { MarkdownRenderer } from '$lib/components/markdown';
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction } from './types';

	let {
		prompt,
		description,
		consentLabel,
		helpText,
		initialValue = false,
		error,
		name = 'consent',
		pending = false,
		disabled = false,
		oncontinue
	}: {
		prompt: string;
		description: string;
		consentLabel: string;
		helpText?: string;
		initialValue?: boolean;
		error?: string;
		name?: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: ComponentAction<true>;
	} = $props();

	let checked = $state(untrack(() => initialValue));
	const blocked = $derived(disabled || pending);
	const errorId = $derived(`${name}-error`);
	const helpId = $derived(`${name}-help`);
	const describedBy = $derived(
		[helpText ? helpId : undefined, error ? errorId : undefined].filter(Boolean).join(' ') ||
			undefined
	);
</script>

<div
	data-slot="consent-card"
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
	aria-busy={pending}
>
	<QuestionCard kind={m.conversation_form_consent()} {prompt} required>
		<div class="text-base leading-relaxed text-foreground">
			<MarkdownRenderer markdown={description} />
		</div>

		<label
			class={checked
				? 'flex w-full cursor-pointer items-start gap-3 rounded-[1.75rem] border-2 border-juno-purple bg-juno-purple-light px-6 py-4 transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-3 focus-within:ring-ring/50'
				: 'flex w-full cursor-pointer items-start gap-3 rounded-[1.75rem] border-2 border-transparent bg-white px-6 py-4 transition-[border-color,background-color,box-shadow] duration-150 hover:border-juno-purple-light focus-within:ring-3 focus-within:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
		>
			<input
				type="checkbox"
				class="sr-only"
				{name}
				bind:checked
				disabled={blocked}
				aria-invalid={Boolean(error)}
				aria-describedby={describedBy}
			/>
			<span
				class={checked
					? 'mt-px flex size-5 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-foreground'
					: 'mt-px size-5 shrink-0 rounded-md border-2 border-foreground/40 bg-white'}
			>
				{#if checked}<CheckIcon class="size-4 stroke-[3] text-white" />{/if}
			</span>
			<span class="text-base leading-6 font-semibold text-foreground">{consentLabel}</span>
		</label>

		{#if helpText}
			<div id={helpId} class="text-sm leading-6 text-muted-foreground">
				<MarkdownRenderer markdown={helpText} />
			</div>
		{/if}

		{#if error}
			<p id={errorId} class="text-sm text-destructive" role="alert">{error}</p>
		{/if}
	</QuestionCard>

	<VotingActionButton
		action="continue"
		color="green"
		disabled={blocked || !checked}
		onclick={() => void oncontinue?.(true)}
	/>
</div>
