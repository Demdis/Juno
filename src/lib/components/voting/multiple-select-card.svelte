<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction, VotingOption } from './types';

	let {
		prompt,
		options,
		initialValues = [],
		maxSelections,
		required = true,
		error,
		name = 'multiple-select',
		pending = false,
		disabled = false,
		oncontinue
	}: {
		prompt: string;
		options: VotingOption[];
		initialValues?: string[];
		maxSelections?: number;
		required?: boolean;
		error?: string;
		name?: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: ComponentAction<string[]>;
	} = $props();

	let values = $state(untrack(() => [...initialValues]));
	const blocked = $derived(disabled || pending);
	const kind = $derived(
		maxSelections
			? m.conversation_form_select_all_limit({ count: maxSelections })
			: m.conversation_form_select_all()
	);
	const errorId = $derived(`${name}-error`);

	function toggle(option: VotingOption) {
		if (blocked || option.disabled) return;
		if (values.includes(option.value)) {
			values = values.filter((value) => value !== option.value);
			return;
		}
		if (maxSelections && values.length >= maxSelections) return;
		values = [...values, option.value];
	}
</script>

<div
	data-slot="multiple-select-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<QuestionCard {kind} {prompt} {required}>
		<div
			class="flex flex-col gap-2"
			aria-invalid={Boolean(error)}
			aria-describedby={error ? errorId : undefined}
		>
			{#each options as option (option.value)}
				{@const selected = values.includes(option.value)}
				{@const maxed = Boolean(maxSelections && values.length >= maxSelections && !selected)}
				<label
					class={selected
						? 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border-[1.5px] border-juno-blue-strong bg-juno-blue-soft px-3.5 py-2.5 text-[15px] leading-5 font-bold text-juno-blue-strong shadow-low transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-2 focus-within:ring-ring/30 focus-within:ring-offset-2'
						: 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border border-border bg-background px-3.5 py-2.5 text-[15px] leading-5 font-medium transition-[border-color,background-color,box-shadow] duration-150 hover:border-juno-blue/80 hover:bg-juno-blue-soft/35 focus-within:border-juno-blue-strong focus-within:ring-2 focus-within:ring-ring/30 focus-within:ring-offset-2 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
				>
					<input
						type="checkbox"
						class="sr-only"
						{name}
						value={option.value}
						checked={selected}
						disabled={blocked || option.disabled || maxed}
						onchange={() => toggle(option)}
					/>
					<span
						class={selected
							? 'flex size-5 shrink-0 items-center justify-center rounded-[5px] border-[1.5px] border-juno-blue-strong bg-juno-blue-strong'
							: 'size-5 shrink-0 rounded-[5px] border-[1.5px] border-input bg-background'}
					>
						{#if selected}<CheckIcon class="size-4 stroke-[3] text-white" />{/if}
					</span>
					{option.label}
				</label>
			{/each}
			{#if error}
				<p id={errorId} class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
		</div>
	</QuestionCard>

	<VotingActionButton
		action="continue"
		color="blue"
		disabled={blocked || (required && values.length === 0)}
		onclick={() => void oncontinue?.([...values])}
	/>
</div>
