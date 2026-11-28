<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import { StarIcon } from 'phosphor-svelte';
	import QuestionCard from './question-card.svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction } from './types';

	let {
		prompt,
		ratingType = 'stars',
		min = 0,
		max = 5,
		lowLabel: _lowLabel,
		highLabel: _highLabel,
		initialValue = null,
		required = false,
		error,
		name = 'rating',
		pending = false,
		disabled = false,
		oncontinue,
		onskip
	}: {
		prompt: string;
		ratingType?: 'stars';
		min?: number;
		max?: number;
		lowLabel?: string;
		highLabel?: string;
		initialValue?: number | null;
		required?: boolean;
		error?: string;
		name?: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: ComponentAction<number | null>;
		onskip?: () => void | Promise<void>;
	} = $props();

	let value = $state<number | null>(untrack(() => initialValue));
	let hovered = $state<number | null>(null);
	const blocked = $derived(disabled || pending);
	const preview = $derived(hovered ?? value);
	const starValues = $derived(
		Array.from(
			{ length: Math.max(max - Math.max(min, 1) + 1, 0) },
			(_, index) => Math.max(min, 1) + index
		)
	);
	const errorId = $derived(`${name}-error`);
	const hovering = $derived(hovered !== null);

	function select(next: number) {
		if (blocked) return;
		value = next;
	}

	function filled(star: number) {
		return preview !== null && preview >= star;
	}

	function committed(star: number) {
		return value !== null && star <= value;
	}

	function fillMuted(star: number) {
		return hovering || !committed(star);
	}

	function fillDelay(star: number) {
		const first = Math.max(min, 1);
		const index = star - first;
		const lastIndex = max - first;
		return `${(filled(star) ? index : lastIndex - index) * 35}ms`;
	}
</script>

<div
	data-slot="rating-card"
	data-rating-type={ratingType}
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
	aria-busy={pending}
>
	<QuestionCard kind={m.conversation_form_rating()} {prompt} {required}>
		<div
			class="flex w-full flex-col items-center gap-3"
			role="radiogroup"
			tabindex="-1"
			aria-invalid={Boolean(error)}
			aria-describedby={error ? errorId : undefined}
			aria-label={m.conversation_form_rating()}
			onmouseleave={() => (hovered = null)}
		>
			<div class="flex items-center justify-center gap-3">
				{#each starValues as star (star)}
					{@const isFilled = filled(star)}
					{@const isMuted = fillMuted(star)}
					{@const delay = fillDelay(star)}
					<label
						class="flex size-12 cursor-pointer items-center justify-center rounded-full focus-within:ring-2 focus-within:ring-ring/50 focus-within:ring-offset-2 has-disabled:cursor-not-allowed has-disabled:opacity-50"
						onmouseenter={() => (hovered = star)}
					>
						<input
							type="radio"
							class="sr-only"
							{name}
							value={star}
							checked={value === star}
							disabled={blocked}
							aria-label={m.conversation_form_rating_value({ value: star, max })}
							onchange={() => select(star)}
							onfocus={() => (hovered = star)}
						/>
						<span class="relative block size-10">
							<StarIcon class="size-10 text-muted-foreground" weight="regular" />
							<StarIcon
								class="pointer-events-none absolute inset-0 size-10 {isMuted
									? 'text-demdis-yellow/40'
									: 'text-demdis-yellow'}"
								weight="fill"
								style="opacity: {isFilled ? 1 : 0}; transform: scale({isFilled
									? 1
									: 0.82}); transition: opacity 180ms ease-out {delay}, transform 180ms ease-out {delay};"
							/>
						</span>
					</label>
				{/each}
			</div>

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
			disabled={blocked || value === null}
			onclick={() => {
				if (value === null) return;
				void oncontinue?.(value);
			}}
		/>
	</div>
</div>
