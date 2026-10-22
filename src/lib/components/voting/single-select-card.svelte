<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type {
		ComponentAction,
		SingleSelectComponentAnswer,
		VotingOption,
		VotingOtherOption
	} from './types';

	let {
		prompt,
		options,
		other,
		initialValue = null,
		initialOtherText,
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
		other?: VotingOtherOption;
		initialValue?: string | null;
		initialOtherText?: string;
		required?: boolean;
		error?: string;
		name?: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: ComponentAction<SingleSelectComponentAnswer>;
		onskip?: () => void | Promise<void>;
	} = $props();

	let value = $state(untrack(() => initialValue));
	let otherSelected = $state(untrack(() => initialOtherText !== undefined));
	let otherText = $state(untrack(() => initialOtherText ?? ''));
	const blocked = $derived(disabled || pending);
	const otherInputId = $derived(`${name}-other-text`);

	function selectOption(optionValue: string) {
		value = optionValue;
		otherSelected = false;
		otherText = '';
	}

	function selectOther() {
		value = null;
		otherSelected = true;
	}
	const errorId = $derived(`${name}-error`);
</script>

<div
	data-slot="single-select-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<QuestionCard kind={m.conversation_form_select_one()} {prompt} {required}>
		<div
			class="flex flex-col gap-2"
			role="radiogroup"
			aria-invalid={Boolean(error)}
			aria-describedby={error ? errorId : undefined}
		>
			{#each options as option (option.value)}
				<label
					class={value === option.value
						? 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border-[1.5px] border-success/40 bg-secondary px-3.5 py-2.5 text-[15px] leading-5 font-bold text-foreground shadow-low transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-2 focus-within:ring-success/30 focus-within:ring-offset-2'
						: 'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-[14px] border border-border bg-background px-3.5 py-2.5 text-[15px] leading-5 font-medium transition-[border-color,background-color,box-shadow] duration-150 hover:border-success/50 hover:bg-secondary/50 focus-within:border-success focus-within:ring-2 focus-within:ring-success/30 focus-within:ring-offset-2 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
				>
					<input
						type="radio"
						class="peer sr-only"
						{name}
						value={option.value}
						checked={value === option.value}
						disabled={blocked || option.disabled}
						onchange={() => selectOption(option.value)}
					/>
					<span
						class={value === option.value
							? 'flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-success bg-background after:size-2.5 after:rounded-full after:bg-success'
							: 'size-5 shrink-0 rounded-full border-[1.5px] border-input bg-background'}
					></span>
					{option.label}
				</label>
			{/each}
			{#if other}
				{@const otherOptionId = `${name}-other-option`}
				<div
					class={otherSelected
						? 'flex min-h-12 w-full items-start gap-3 rounded-[14px] border-[1.5px] border-success/40 bg-secondary px-3.5 py-2.5 text-[15px] leading-5 font-bold text-foreground shadow-low transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-2 focus-within:ring-success/30 focus-within:ring-offset-2'
						: 'flex min-h-12 w-full items-center gap-3 rounded-[14px] border border-border bg-background px-3.5 py-2.5 text-[15px] leading-5 font-medium transition-[border-color,background-color,box-shadow] duration-150 hover:border-success/50 hover:bg-secondary/50 focus-within:border-success focus-within:ring-2 focus-within:ring-success/30 focus-within:ring-offset-2 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
				>
					<input
						id={otherOptionId}
						type="radio"
						class="peer sr-only"
						{name}
						checked={otherSelected}
						disabled={blocked}
						onchange={selectOther}
					/>
					<label for={otherOptionId} class="mt-px cursor-pointer">
						<span
							class={otherSelected
								? 'flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-success bg-background after:size-2.5 after:rounded-full after:bg-success'
								: 'block size-5 shrink-0 rounded-full border-[1.5px] border-input bg-background'}
						></span>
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
								class="mt-2 h-11 w-full rounded-[10px] border border-input bg-background px-3 text-[15px] font-normal outline-none focus:border-success focus:ring-2 focus:ring-success/30"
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
			disabled={blocked ||
				(required && !value && !otherSelected) ||
				(otherSelected && !otherText.trim())}
			onclick={() => void oncontinue?.(otherSelected ? { value: null, otherText } : { value })}
		/>
	</div>
</div>
