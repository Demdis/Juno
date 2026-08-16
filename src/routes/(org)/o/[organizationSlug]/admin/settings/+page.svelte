<script lang="ts">
	import AvatarUpload from '$lib/components/avatar-upload.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initials = $derived(
		data.organization.name
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase()
	);
	const errorMessage = $derived.by(() => {
		switch (form?.error) {
			case 'organization-not-found':
				return m.organization_admin_settings_organization_not_found();
			case 'name-required':
				return m.organization_admin_settings_name_required();
			case 'name-too-long':
				return m.organization_admin_settings_name_too_long();
			case 'logo-required':
				return m.organization_admin_settings_logo_required();
			case 'logo-too-large':
				return m.organization_admin_settings_logo_too_large();
			case 'logo-type-invalid':
				return m.organization_admin_settings_logo_type_invalid();
			case 'logo-action-invalid':
				return m.organization_admin_settings_logo_action_invalid();
			default:
				return null;
		}
	});
</script>

<svelte:head>
	<title>{m.organization_admin_settings_title()} · {data.organization.name} · Juno</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_admin_chrome_description()}
		</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.organization_admin_settings_title()}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.organization_admin_settings_description()}
		</p>
	</header>

	{#if errorMessage}
		<p
			class="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			{errorMessage}
		</p>
	{:else if form?.success}
		<p
			class="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900"
			role="status"
		>
			{m.organization_admin_settings_saved()}
		</p>
	{/if}

	<form method="POST" enctype="multipart/form-data" class="mt-8 space-y-8">
		<section class="rounded-xl border bg-card p-6 shadow-sm">
			<h2 class="text-lg font-semibold">{m.organization_admin_settings_identity_title()}</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				{m.organization_admin_settings_identity_description()}
			</p>

			<div class="mt-6 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
				<div class="space-y-2">
					<span class="block text-sm font-medium">{m.organization_admin_settings_logo_label()}</span
					>
					<AvatarUpload
						name="logo"
						label={m.organization_admin_settings_logo_label()}
						value={data.organization.logo}
						alt=""
						fallback={initials || 'ORG'}
						shape="square"
						accept="image/png,image/jpeg,image/webp"
					/>
					<p class="max-w-56 text-xs text-muted-foreground">
						{m.organization_admin_settings_logo_hint()}
					</p>
				</div>

				<label class="grid gap-2 text-sm font-medium">
					{m.organization_admin_settings_name_label()}
					<Input
						name="name"
						value={form?.name ?? data.organization.name}
						maxlength={100}
						required
						autocomplete="organization"
					/>
				</label>
			</div>
		</section>

		<div class="flex justify-end">
			<Button type="submit">{m.organization_admin_settings_save()}</Button>
		</div>
	</form>
</div>
