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

<section data-slot="participant-statement-composer" class="w-full max-w-[600px]">
	{#if submitted}
		<div>
			<div class="flex flex-col items-center rounded-xl bg-muted px-6 py-7 text-center">
				<span
					class="flex size-10 items-center justify-center rounded-full bg-success text-success-foreground"
				>
					<CheckIcon class="size-5" strokeWidth={2.5} />
				</span>
				<h2 class="mt-4 text-xl font-semibold tracking-tight">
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
		<div>
			<h2 class="font-sans text-xl font-medium tracking-tight">
				<label for="participant-statement" class="cursor-text">
					{m.conversation_statement_missing_title()}
				</label>
			</h2>

			<Textarea
				id="participant-statement"
				data-butterfly-statement-input
				data-butterfly-anchor="participant-statement-input"
				bind:value={body}
				aria-label={m.conversation_statement_input_label()}
				placeholder={m.conversation_statement_placeholder()}
				disabled={blocked}
				aria-invalid={Boolean(error) || overLimit}
				aria-describedby={error
					? 'participant-statement-error'
					: overLimit
						? 'participant-statement-limit'
						: 'participant-statement-hint'}
				class="mt-2 min-h-28 max-h-40 resize-none overflow-y-auto rounded-xl border-input px-4 py-3 text-base leading-6 shadow-none {overLimit
					? 'statement-limit-shake'
					: ''}"
			/>

			<div class="mt-2 flex items-start justify-between gap-4">
				<div class="relative min-h-4 flex-1 overflow-hidden">
					{#if error}
						<p
							id="participant-statement-error"
							class="absolute inset-0 text-xs leading-4 text-destructive"
							role="alert"
							in:fly={{ x: 12, duration: 150 }}
							out:fly={{ x: -12, duration: 150 }}
						>
							{error}
						</p>
					{:else if overLimit}
						<p
							id="participant-statement-limit"
							class="absolute inset-0 text-xs leading-4 text-destructive"
							role="status"
							in:fly={{ x: 12, duration: 150 }}
							out:fly={{ x: -12, duration: 150 }}
						>
							{m.conversation_statement_max_length({
								maxLength: statementBodyLimits.maxLength
							})}
						</p>
					{:else}
						<p
							id="participant-statement-hint"
							class="absolute inset-0 text-xs leading-4 text-muted-foreground"
							in:fly={{ x: 12, duration: 150 }}
							out:fly={{ x: -12, duration: 150 }}
						>
							{m.conversation_statement_hint()}
						</p>
					{/if}
				</div>
				<button
					type="button"
					disabled={blocked || !valid}
					class="h-11 shrink-0 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-[color,background-color,opacity] duration-150 ease-standard hover:opacity-85 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 motion-reduce:transition-none"
					onclick={() => void submit()}
				>
					{pending ? m.conversation_statement_submitting() : m.conversation_statement_share()}
				</button>
			</div>
		</div>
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
