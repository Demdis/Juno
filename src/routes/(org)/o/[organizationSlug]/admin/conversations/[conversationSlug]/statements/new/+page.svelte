<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as m from '$lib/paraglide/messages';
	import { statementBodyLimits } from '$lib/statement-content';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const statementsHref = $derived(
		resolve(
			`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/statements` as `/o/${string}/admin/conversations/${string}/statements`
		)
	);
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

	<form method="POST" use:enhance class="mt-8 rounded-xl border bg-background p-6 shadow-sm">
		<label for="statement-body" class="text-sm font-medium"
			>{m.organization_admin_statement_body_label()}</label
		>
		<Textarea
			id="statement-body"
			name="body"
			required
			minlength={statementBodyLimits.minLength}
			maxlength={statementBodyLimits.maxLength}
			class="mt-2 min-h-32 resize-y"
			placeholder={m.organization_admin_statement_body_placeholder()}
		/>
		<p class="mt-2 text-xs text-muted-foreground">
			{m.organization_admin_statement_anonymous_note()}
		</p>
		{#if form?.message}
			<p class="mt-3 text-sm text-destructive" role="alert">{form.message}</p>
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
