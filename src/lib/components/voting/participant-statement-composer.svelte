<script lang="ts">
	import { fly } from 'svelte/transition';
	import { CheckIcon } from '@lucide/svelte';
	import * as m from '$lib/paraglide/messages';
	import { Textarea } from '$lib/components/ui/textarea';
	import { statementBodyLimits } from '$lib/statement-content';

	let {
		disabled = false,
		onsubmit
	}: {
		disabled?: boolean;
		onsubmit: (body: string) => Promise<void>;
	} = $props();

	let body = $state('');
	let pending = $state(false);
	let error = $state<string | null>(null);
	let submitted = $state(false);
	const normalizedBody = $derived(body.trim());
	const overLimit = $derived(normalizedBody.length > statementBodyLimits.maxLength);
	const valid = $derived(normalizedBody.length >= statementBodyLimits.minLength && !overLimit);
	const blocked = $derived(disabled || pending);

	async function submit() {
		if (blocked) return;
		if (!valid) {
			error = m.conversation_statement_length_error();
			return;
		}

		pending = true;
		error = null;
		try {
			await onsubmit(normalizedBody);
			body = '';
			submitted = true;
		} catch {
			error = m.conversation_statement_submit_error();
		} finally {
			pending = false;
		}
	}
</script>

<section data-slot="participant-statement-composer" class="w-full max-w-[1000px]">
	{#if submitted}
		<div>
			<div class="flex flex-col items-center px-6 py-4 text-center">
				<span
					class="flex size-10 items-center justify-center rounded-full bg-success text-success-foreground"
				>
					<CheckIcon class="size-5" strokeWidth={2.5} />
				</span>
				<h2 class="mt-4 font-heading text-title font-bold">
					{m.conversation_statement_thanks()}
				</h2>
			</div>
			<button
				type="button"
				class="mt-4 ml-auto block h-11 rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				onclick={() => (submitted = false)}
			>
				{m.conversation_statement_done()}
			</button>
		</div>
	{:else}
		<form
			onsubmit={(event) => {
				event.preventDefault();
				void submit();
			}}
		>
			<h2 class="font-heading text-title font-bold">
				<label for="participant-statement" class="cursor-text">
					{m.conversation_statement_missing_title()}
				</label>
			</h2>
			<p id="participant-statement-hint" class="mt-2 text-lead text-muted-foreground">
				{m.conversation_statement_composer_hint()}
			</p>

			<div class="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
				<Textarea
					id="participant-statement"
					rows={1}
					onkeydown={(event) => {
						// Enter shares, Shift+Enter adds a line; never interrupt IME composition.
						if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
						event.preventDefault();
						event.currentTarget.form?.requestSubmit();
					}}
					data-butterfly-statement-input
					data-butterfly-anchor="participant-statement-input"
					bind:value={body}
					aria-label={m.conversation_statement_input_label()}
					placeholder={m.conversation_statement_placeholder()}
					autocomplete="off"
					disabled={blocked}
					aria-invalid={Boolean(error) || overLimit}
					aria-describedby={error
						? 'participant-statement-error'
						: overLimit
							? 'participant-statement-limit'
							: 'participant-statement-hint'}
					class="max-h-48 min-h-14 min-w-0 resize-none overflow-y-auto rounded-[1.75rem] border border-juno-purple bg-white px-6 py-4 text-base leading-6 shadow-none focus-visible:border-juno-purple-ink sm:min-h-16 sm:flex-1 sm:rounded-[2rem] sm:px-8 sm:py-[18px] sm:text-lg sm:leading-7 md:text-lg {overLimit
						? 'statement-limit-shake'
						: ''}"
				/>
				<button
					type="submit"
					disabled={blocked || !valid}
					aria-label={m.conversation_statement_share()}
					class="h-14 shrink-0 rounded-full bg-primary px-10 font-heading text-lg font-bold text-primary-foreground transition-[background-color,color] duration-150 ease-standard hover:bg-foreground hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-juno-purple-light disabled:text-muted-foreground motion-reduce:transition-none sm:h-16 sm:w-56 sm:text-xl"
				>
					{pending ? m.conversation_statement_submitting() : m.conversation_statement_share_short()}
				</button>
			</div>

			{#if error}
				<p
					id="participant-statement-error"
					class="mt-3 px-6 text-sm text-destructive"
					role="alert"
					in:fly={{ y: -4, duration: 150 }}
				>
					{error}
				</p>
			{:else if overLimit}
				<p
					id="participant-statement-limit"
					class="mt-3 px-6 text-sm text-destructive"
					role="status"
					in:fly={{ y: -4, duration: 150 }}
				>
					{m.conversation_statement_max_length({ maxLength: statementBodyLimits.maxLength })}
				</p>
			{/if}
		</form>
	{/if}
</section>

<style>
	:global(.statement-limit-shake) {
		animation: statement-limit-shake 240ms ease-out;
	}

	@keyframes statement-limit-shake {
		0%,
		100% {
			transform: translateX(0);
		}
		30% {
			transform: translateX(-4px);
		}
		60% {
			transform: translateX(3px);
		}
		80% {
			transform: translateX(-1px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.statement-limit-shake) {
			animation: none;
		}
	}
</style>
