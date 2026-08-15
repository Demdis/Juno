<script lang="ts">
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
</script>

<div
	data-slot="consent-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<QuestionCard kind="Consent" {prompt} required>
		<div class="rounded-[14px] bg-muted px-[18px] py-3 text-sm leading-[22px] text-[#2c2c2c]">
			{description}
		</div>

		<label
			class={checked
				? 'flex cursor-pointer items-start gap-3.5 rounded-[14px] border-[1.5px] border-[#f2cb05] bg-[#fffbe8] p-3'
				: 'flex cursor-pointer items-start gap-3.5 rounded-[14px] border border-border bg-background p-3'}
		>
			<input
				type="checkbox"
				class="sr-only"
				{name}
				bind:checked
				disabled={blocked}
				aria-invalid={Boolean(error)}
				aria-describedby={error ? errorId : undefined}
			/>
			<span
				class={checked
					? 'flex size-[22px] shrink-0 items-center justify-center rounded-md border-[1.5px] border-black bg-[#f2cb05]'
					: 'size-[22px] shrink-0 rounded-md border-[1.5px] border-[#8e8e8e] bg-background'}
			>
				{#if checked}<CheckIcon class="size-4 stroke-[3] text-black" />{/if}
			</span>
			<span class="flex flex-col gap-1">
				<span class="text-[15px] leading-[21px] font-bold text-[#2c2c2c]">{consentLabel}</span>
				{#if helpText}
					<span class="text-xs leading-[19px] text-muted-foreground">{helpText}</span>
				{/if}
			</span>
		</label>

		{#if error}
			<p id={errorId} class="text-sm text-destructive" role="alert">{error}</p>
		{/if}
	</QuestionCard>

	<VotingActionButton
		action="continue"
		disabled={blocked || !checked}
		onclick={() => void oncontinue?.(true)}
	/>
</div>
