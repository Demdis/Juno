<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import { conversationLanguageOptions } from '$lib/conversation-languages';
	import * as m from '$lib/paraglide/messages';
	import { statementBodyLimits } from '$lib/statement-content';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const statementsHref = $derived(
		resolve(
			`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/statements` as `/o/${string}/admin/conversations/${string}/statements`
		)
	);
	let bodies = $state<Record<string, string>>(form?.bodies ?? {});

	const languageLabel = (code: string) =>
		conversationLanguageOptions.find((option) => option.code === code)?.label ?? code;

	function submitOnShiftEnter(event: KeyboardEvent) {
		if (event.key !== 'Enter' || !event.shiftKey || event.isComposing) return;
		event.preventDefault();
		(event.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
	}
</script>

<div class="mt-8 max-w-2xl">
	<a
		href={statementsHref}
		class="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
	>
		<ArrowLeftIcon class="size-4" />
		{m.organization_admin_statements_title()}
	</a>
	<header class="mt-5">
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_admin_conversation_navigation_label()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.organization_admin_add_statement_title()}
		</h2>
		<p class="mt-2 text-sm text-muted-foreground">
			{m.organization_admin_add_statement_description()}
		</p>
	</header>

	<form
		method="POST"
		use:enhance={() => {
			return async ({ result, update }) => {
				await update({ reset: false });
				if (result.type !== 'success' || !result.data?.created) return;
				toast.success(m.organization_admin_add_statement_created());
				bodies = {};
				await tick();
				document.getElementById(`statement-body-${data.preferredLanguage}`)?.focus();
			};
		}}
		class="mt-8 rounded-xl border bg-background p-6 shadow-sm"
	>
		<div class="grid gap-5">
			{#each data.languages as option (option)}
				<div>
					<Label for={`statement-body-${option}`}>{languageLabel(option)}</Label>
					<Textarea
						id={`statement-body-${option}`}
						name={`body-${option}`}
						bind:value={bodies[option]}
						required={data.languages.length === 1}
						autofocus={option === data.preferredLanguage}
						minlength={statementBodyLimits.minLength}
						maxlength={statementBodyLimits.maxLength}
						class="mt-2 min-h-28 resize-y"
						placeholder={m.organization_admin_statement_body_placeholder()}
						onkeydown={submitOnShiftEnter}
					/>
				</div>
			{/each}
		</div>
		<p class="mt-2 text-xs text-muted-foreground">
			{m.organization_admin_add_statement_shortcut_hint()}
		</p>
		<p class="mt-1 text-xs text-muted-foreground">
			{m.organization_admin_statement_anonymous_note()}
		</p>
		{#if form?.message}
			<p class="mt-3 text-sm text-destructive" role="alert">{form.message}</p>
		{/if}
		{#if form?.created}
			<p class="sr-only" role="status">{m.organization_admin_add_statement_created()}</p>
		{/if}
		<div class="mt-5 flex justify-end">
			<button
				type="submit"
				class="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-85 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				{m.organization_admin_add_statement_action()}
			</button>
		</div>
	</form>
</div>
