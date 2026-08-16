<script lang="ts">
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
	const valid = $derived(
		normalizedBody.length >= statementBodyLimits.minLength &&
			normalizedBody.length <= statementBodyLimits.maxLength
	);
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
		<div class="rounded-[21px] border border-border bg-card p-6 shadow-sm sm:p-7">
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
		<div class="rounded-[21px] border border-border bg-card p-6 shadow-sm sm:p-7">
			<div>
				<h2 class="font-sans text-xl font-medium tracking-tight">
					{m.conversation_statement_missing_title()}
				</h2>
				<p class="mt-1 text-sm leading-5 text-muted-foreground">
					{m.conversation_statement_missing_description()}
				</p>
			</div>

			<label for="participant-statement" class="sr-only">
				{m.conversation_statement_input_label()}
			</label>
			<Textarea
				id="participant-statement"
				bind:value={body}
				placeholder={m.conversation_statement_placeholder()}
				maxlength={statementBodyLimits.maxLength}
				disabled={blocked}
				aria-invalid={Boolean(error)}
				aria-describedby={error ? 'participant-statement-error' : 'participant-statement-hint'}
				class="mt-4 min-h-28 max-h-40 resize-none overflow-y-auto rounded-xl border-input px-4 py-3 text-base leading-6 shadow-none"
			/>

			<div class="mt-2 flex justify-between gap-4 text-xs leading-4 text-muted-foreground">
				{#if error}
					<p id="participant-statement-error" class="text-destructive" role="alert">{error}</p>
				{:else}
					<p id="participant-statement-hint">{m.conversation_statement_hint()}</p>
				{/if}
				<span class="ml-auto shrink-0">{body.length} / {statementBodyLimits.maxLength}</span>
			</div>

			<div class="mt-5 flex justify-end">
				<button
					type="button"
					disabled={blocked || !valid}
					class="h-11 shrink-0 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
					onclick={() => void submit()}
				>
					{pending ? m.conversation_statement_submitting() : m.conversation_statement_share()}
				</button>
			</div>
		</div>
	{/if}
</section>
