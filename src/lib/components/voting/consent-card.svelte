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
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<QuestionCard kind={m.conversation_form_consent()} {prompt} required>
		<div class="rounded-[14px] bg-muted px-[18px] py-3 text-sm leading-[22px] text-foreground">
			<MarkdownRenderer markdown={description} />
		</div>

		<label
			class={checked
				? 'flex w-full cursor-pointer items-start gap-3 rounded-[14px] border-[1.5px] border-success/40 bg-secondary px-3.5 py-3 shadow-low transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-2 focus-within:ring-success/30 focus-within:ring-offset-2'
				: 'flex w-full cursor-pointer items-start gap-3 rounded-[14px] border border-border bg-background px-3.5 py-3 transition-[border-color,background-color,box-shadow] duration-150 hover:border-success/50 hover:bg-secondary/50 focus-within:border-success focus-within:ring-2 focus-within:ring-success/30 focus-within:ring-offset-2 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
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
					? 'mt-px flex size-5 shrink-0 items-center justify-center rounded-[5px] border-[1.5px] border-success bg-success'
					: 'mt-px size-5 shrink-0 rounded-[5px] border-[1.5px] border-input bg-background'}
			>
				{#if checked}<CheckIcon class="size-4 stroke-[3] text-white" />{/if}
			</span>
			<span class="text-[15px] leading-[21px] font-bold text-foreground">{consentLabel}</span>
		</label>

		{#if helpText}
			<div id={helpId} class="text-xs leading-[19px] text-muted-foreground">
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
