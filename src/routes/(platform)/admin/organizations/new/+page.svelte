<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>{m.platform_admin_create_organization_page_title()}</title></svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">{m.platform_admin_title()}</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.platform_admin_create_organization()}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.platform_admin_create_organization_description()}
		</p>
	</header>

	<form
		method="POST"
		use:enhance
		class="mt-8 grid max-w-3xl gap-4 rounded-xl border bg-background p-5 shadow-sm sm:grid-cols-2"
	>
		{#if form?.message}
			<p
				class="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive sm:col-span-2"
				role="alert"
			>
				{form.message}
			</p>
		{/if}
		<label class="grid gap-1.5 text-sm font-medium">
			{m.platform_admin_organization_name()}
			<Input name="name" required autocomplete="organization" value={form?.name ?? ''} autofocus />
		</label>
		<label class="grid gap-1.5 text-sm font-medium">
			{m.platform_admin_requested_address()}
			<Input
				name="slug"
				required
				pattern="[a-z0-9-]+"
				placeholder="example-org"
				value={form?.slug ?? ''}
			/>
		</label>
		<label class="grid gap-1.5 text-sm font-medium sm:col-span-2">
			{m.platform_admin_contact_email()}
			<Input
				name="ownerEmail"
				type="email"
				required
				autocomplete="email"
				value={form?.ownerEmail ?? ''}
			/>
			<span class="text-xs font-normal text-muted-foreground">
				{m.platform_admin_create_organization_owner_hint()}
			</span>
		</label>
		<div class="flex gap-3 sm:col-span-2">
			<Button type="submit">{m.platform_admin_create_organization_submit()}</Button>
			<Button href="/admin/organizations" variant="outline">{m.organization_admin_cancel()}</Button>
		</div>
	</form>
</div>
