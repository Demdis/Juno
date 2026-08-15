<script lang="ts">
	import { untrack } from 'svelte';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction, VotingOption } from './types';

	let {
		prompt,
		options,
		initialValue = null,
		required = false,
		error,
		name = 'single-select',
		pending = false,
		disabled = false,
		oncontinue,
		onskip
	}: {
		prompt: string;
		options: VotingOption[];
		initialValue?: string | null;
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
	const errorId = $derived(`${name}-error`);
</script>

<div
	data-slot="single-select-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<QuestionCard kind="Select one" {prompt} {required}>
		<div
			class="flex flex-col gap-2"
			role="radiogroup"
			aria-invalid={Boolean(error)}
			aria-describedby={error ? errorId : undefined}
		>
			{#each options as option (option.value)}
				<label
					class={value === option.value
						? 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border-[1.5px] border-[#f2cb05] bg-[#fffbe8] px-3.5 py-2.5 text-[15px] leading-5 font-bold'
						: 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border border-border bg-background px-3.5 py-2.5 text-[15px] leading-5 font-medium'}
				>
					<input
						type="radio"
						class="peer sr-only"
						{name}
						value={option.value}
						checked={value === option.value}
						disabled={blocked || option.disabled}
						onchange={() => (value = option.value)}
					/>
					<span
						class={value === option.value
							? 'flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-black after:size-2.5 after:rounded-full after:bg-black'
							: 'size-5 shrink-0 rounded-full border-[1.5px] border-[#a0a0a0]'}
					></span>
					{option.label}
				</label>
			{/each}
			{#if error}
				<p id={errorId} class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
		</div>
	</QuestionCard>

	<div class="flex flex-wrap items-center justify-center gap-3">
		{#if !required && onskip}
			<VotingActionButton action="skip" disabled={blocked} onclick={() => void onskip?.()} />
		{/if}
		<VotingActionButton
			action="continue"
			disabled={blocked || (required && !value)}
			onclick={() => void oncontinue?.(value)}
		/>
	</div>
</div>
