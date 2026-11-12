<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type {
		ComponentAction,
		MultipleSelectComponentAnswer,
		VotingOption,
		VotingOtherOption
	} from './types';

	let {
		prompt,
		options,
		other,
		initialValues = [],
		initialOtherText,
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
		other?: VotingOtherOption;
		initialValues?: string[];
		initialOtherText?: string;
		maxSelections?: number;
		required?: boolean;
		error?: string;
		name?: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: ComponentAction<MultipleSelectComponentAnswer>;
	} = $props();

	let values = $state(untrack(() => [...initialValues]));
	let otherSelected = $state(untrack(() => initialOtherText !== undefined));
	let otherText = $state(untrack(() => initialOtherText ?? ''));
	const blocked = $derived(disabled || pending);
	const selectionCount = $derived(values.length + (otherSelected ? 1 : 0));
	const otherInputId = $derived(`${name}-other-text`);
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
		if (maxSelections && selectionCount >= maxSelections) return;
		values = [...values, option.value];
	}

	function toggleOther() {
		if (blocked) return;
		if (otherSelected) {
			otherSelected = false;
			otherText = '';
			return;
		}
		if (maxSelections && selectionCount >= maxSelections) return;
		otherSelected = true;
	}
</script>

<div
	data-slot="multiple-select-card"
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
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
				{@const maxed = Boolean(maxSelections && selectionCount >= maxSelections && !selected)}
				<label
					class={selected
						? 'flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[1.75rem] border-2 border-juno-purple bg-juno-purple-light px-6 py-3 text-base leading-6 font-semibold text-foreground transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-3 focus-within:ring-ring/50'
						: 'flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[1.75rem] border-2 border-transparent bg-white px-6 py-3 text-base leading-6 font-medium transition-[border-color,background-color,box-shadow] duration-150 hover:border-juno-purple-light focus-within:ring-3 focus-within:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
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
							? 'flex size-5 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-foreground'
							: 'size-5 shrink-0 rounded-md border-2 border-foreground/40 bg-white'}
					>
						{#if selected}<CheckIcon class="size-4 stroke-[3] text-white" />{/if}
					</span>
					{option.label}
				</label>
			{/each}
			{#if other}
				{@const otherMaxed = Boolean(
					maxSelections && selectionCount >= maxSelections && !otherSelected
				)}
				{@const otherOptionId = `${name}-other-option`}
				<div
					class={otherSelected
						? 'flex w-full items-start gap-3 rounded-[1.75rem] border-2 border-juno-purple bg-juno-purple-light px-6 py-3 text-base leading-6 font-semibold text-foreground transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-3 focus-within:ring-ring/50'
						: 'flex min-h-14 w-full items-center gap-3 rounded-[1.75rem] border-2 border-transparent bg-white px-6 py-3 text-base leading-6 font-medium transition-[border-color,background-color,box-shadow] duration-150 hover:border-juno-purple-light focus-within:ring-3 focus-within:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
				>
					<input
						id={otherOptionId}
						type="checkbox"
						class="sr-only"
						{name}
						checked={otherSelected}
						disabled={blocked || otherMaxed}
						onchange={toggleOther}
					/>
					<label for={otherOptionId} class="mt-px cursor-pointer">
						<span
							class={otherSelected
								? 'flex size-5 shrink-0 items-center justify-center rounded-md border-2 border-foreground bg-foreground'
								: 'block size-5 shrink-0 rounded-md border-2 border-foreground/40 bg-white'}
						>
							{#if otherSelected}<CheckIcon class="size-4 stroke-[3] text-white" />{/if}
						</span>
					</label>
					<div class="min-w-0 flex-1">
						<label for={otherOptionId} class="block cursor-pointer">{other.label}</label>
						{#if otherSelected}
							<label for={otherInputId} class="sr-only">{other.label}</label>
							<input
								id={otherInputId}
								name={`${name}-other`}
								bind:value={otherText}
								placeholder={other.placeholder}
								maxlength={other.maxLength}
								disabled={blocked}
								required
								class="mt-2 h-11 w-full rounded-full border border-juno-purple bg-white px-5 text-base font-normal outline-none focus:border-juno-purple-ink focus:ring-3 focus:ring-ring/50"
							/>
						{/if}
					</div>
				</div>
			{/if}
			{#if error}
				<p id={errorId} class="text-sm text-destructive" role="alert">{error}</p>
			{/if}
		</div>
	</QuestionCard>

	<VotingActionButton
		action="continue"
		color="green"
		disabled={blocked || (required && selectionCount === 0) || (otherSelected && !otherText.trim())}
		onclick={() =>
			void oncontinue?.(
				otherSelected ? { values: [...values], otherText } : { values: [...values] }
			)}
	/>
</div>
