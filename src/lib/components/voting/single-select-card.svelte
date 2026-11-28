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
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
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
						? 'flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[1.75rem] border-2 border-juno-purple bg-juno-purple-light px-6 py-3 text-base leading-6 font-semibold text-foreground transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-3 focus-within:ring-ring/50'
						: 'flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[1.75rem] border-2 border-transparent bg-white px-6 py-3 text-base leading-6 font-medium transition-[border-color,background-color,box-shadow] duration-150 hover:border-juno-purple-light focus-within:ring-3 focus-within:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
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
							? 'flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-white after:size-2.5 after:rounded-full after:bg-foreground'
							: 'size-5 shrink-0 rounded-full border-2 border-foreground/40 bg-white'}
					></span>
					{option.label}
				</label>
			{/each}
			{#if other}
				{@const otherOptionId = `${name}-other-option`}
				<div
					class={otherSelected
						? 'flex min-h-14 w-full items-start gap-3 rounded-[1.75rem] border-2 border-juno-purple bg-juno-purple-light px-6 py-3 text-base leading-6 font-semibold text-foreground transition-[border-color,background-color,box-shadow] duration-150 focus-within:ring-3 focus-within:ring-ring/50'
						: 'flex min-h-14 w-full items-center gap-3 rounded-[1.75rem] border-2 border-transparent bg-white px-6 py-3 text-base leading-6 font-medium transition-[border-color,background-color,box-shadow] duration-150 hover:border-juno-purple-light focus-within:ring-3 focus-within:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50'}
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
								? 'flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-white after:size-2.5 after:rounded-full after:bg-foreground'
								: 'block size-5 shrink-0 rounded-full border-2 border-foreground/40 bg-white'}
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
			disabled={blocked ||
				(required && !value && !otherSelected) ||
				(otherSelected && !otherText.trim())}
			onclick={() => void oncontinue?.(otherSelected ? { value: null, otherText } : { value })}
		/>
	</div>
</div>
