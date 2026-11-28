<script lang="ts">
	import { enhance } from '$app/forms';
	import ConversationLanguageSelect from '$lib/components/conversation-language-select.svelte';
	import CoverImageUpload from '$lib/components/cover-image-upload.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as m from '$lib/paraglide/messages';
	import CheckIcon from '@lucide/svelte/icons/check';
	import { untrack } from 'svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let selectedLanguages = $state<string[]>(untrack(() => form?.languages ?? ['en']));
	let description = $state(untrack(() => form?.description ?? ''));
	const listHref = $derived(`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations`);
</script>

<svelte:head
	><title
		>{m.organization_admin_meta_title({
			section: m.organization_admin_create_draft(),
			organization: data.organization.name
		})}</title
	></svelte:head
>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_admin_new_conversation()}
		</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.organization_admin_create_draft()}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.organization_admin_create_description()}
		</p>
	</header>

	<div class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,2fr)_20rem]">
		<form
			method="POST"
			enctype="multipart/form-data"
			use:enhance
			class="grid gap-6 rounded-xl border bg-background p-6 shadow-sm"
		>
			<h2 class="text-lg font-semibold">{m.organization_admin_conversation_details()}</h2>
			{#if form?.message}<p class="text-sm text-destructive" role="alert">{form.message}</p>{/if}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.organization_admin_title_label()}
				<Input name="title" value={form?.title ?? ''} required autofocus />
			</label>
			<CoverImageUpload
				label={m.organization_admin_conversation_cover_label()}
				hint={m.organization_admin_conversation_cover_hint()}
			/>
			<div class="grid gap-1.5 text-sm font-medium">
				<span>{m.organization_admin_conversation_languages()}</span>
				<ConversationLanguageSelect
					options={data.languageOptions}
					bind:selected={selectedLanguages}
				/>
				<span class="text-xs font-normal text-muted-foreground">
					{m.organization_admin_languages_hint()}
				</span>
			</div>
			<label class="grid gap-1.5 text-sm font-medium">
				<span>{m.organization_admin_conversation_description_label()}</span>
				<span class="text-xs font-normal text-muted-foreground">
					{m.organization_admin_conversation_description_hint()}
				</span>
				<Textarea
					name="description"
					bind:value={description}
					rows={6}
					aria-label={m.organization_admin_conversation_description_aria_label()}
				/>
			</label>
			<div class="flex gap-3">
				<Button type="submit">{m.organization_admin_create_draft_action()}</Button>
				<Button href={listHref} variant="outline">{m.organization_admin_cancel()}</Button>
			</div>
		</form>

		<aside class="h-fit rounded-xl border bg-muted/30 p-6">
			<h2 class="font-semibold">{m.organization_admin_after_creation()}</h2>
			<ul class="mt-4 grid gap-3 text-sm text-muted-foreground">
				<li class="flex gap-2">
					<CheckIcon
						class="mt-0.5 size-4 shrink-0 text-foreground"
					/>{m.organization_admin_after_seed()}
				</li>
				<li class="flex gap-2">
					<CheckIcon
						class="mt-0.5 size-4 shrink-0 text-foreground"
					/>{m.organization_admin_after_access()}
				</li>
				<li class="flex gap-2">
					<CheckIcon
						class="mt-0.5 size-4 shrink-0 text-foreground"
					/>{m.organization_admin_after_open()}
				</li>
			</ul>
		</aside>
	</div>
</div>
