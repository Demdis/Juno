<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const listHref = $derived(`/o/${encodeURIComponent(data.organization.slug)}/admin/sources`);
</script>

<svelte:head>
	<title>{m.organization_sources_create_title()} · {data.organization.name}</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_sources_title()}
		</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.organization_sources_create_title()}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.organization_sources_create_description()}
		</p>
	</header>

	<form method="POST" class="mt-8 grid gap-5 rounded-xl border bg-background p-6 shadow-sm">
		{#if form?.message}
			<p class="text-sm text-destructive" role="alert">{form.message}</p>
		{/if}
		<div class="grid gap-2">
			<Label for="source-name">{m.organization_sources_name()}</Label>
			<Input id="source-name" name="name" maxlength={120} required autofocus />
		</div>
		<div class="grid gap-2">
			<Label for="source-tags">{m.organization_sources_tags()}</Label>
			<Input
				id="source-tags"
				name="tags"
				placeholder={m.organization_sources_tags_placeholder()}
				aria-describedby="source-tags-help"
			/>
			<p id="source-tags-help" class="text-xs text-muted-foreground">
				{m.organization_sources_tags_help()}
			</p>
		</div>
		<div class="grid gap-2">
			<Label for="source-note">{m.organization_sources_note()}</Label>
			<Textarea id="source-note" name="note" maxlength={2000} rows={3} />
		</div>
		<div class="flex gap-3">
			<Button type="submit">{m.organization_sources_create_action()}</Button>
			<Button href={listHref} variant="outline">{m.organization_admin_cancel()}</Button>
		</div>
	</form>
</div>
