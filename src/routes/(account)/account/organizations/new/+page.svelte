<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import AvatarUpload from '$lib/components/avatar-upload.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as m from '$lib/paraglide/messages';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const generatedLogos = $derived([
		{
			url: `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(`${data.contactEmail}-one`)}`,
			alt: m.account_org_application_logo_shapes_alt()
		},
		{
			url: `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(`${data.contactEmail}-two`)}`,
			alt: m.account_org_application_logo_identicon_alt()
		},
		{
			url: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(data.contactEmail)}`,
			alt: m.account_org_application_logo_initials_alt()
		}
	]);

	const errorMessages = {
		not_enabled: m.account_org_application_error_not_enabled,
		required: m.account_org_application_error_required,
		invalid_name: m.account_org_application_error_invalid_name,
		invalid_slug: m.account_org_application_error_invalid_slug,
		slug_in_use: m.account_org_application_error_slug_in_use,
		blocking: m.account_org_application_error_blocking,
		submit_failed: m.account_org_application_error_submit
	};

	const slugify = (value: string) =>
		value
			.normalize('NFKD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');

	function updateName(event: Event) {
		const nameInput = event.currentTarget as HTMLInputElement;
		const slugInput = nameInput.form?.elements.namedItem('slug');
		if (slugInput instanceof HTMLInputElement && slugInput.dataset.edited !== 'true') {
			slugInput.value = slugify(nameInput.value);
		}
	}

	function updateSlug(event: Event) {
		const slugInput = event.currentTarget as HTMLInputElement;
		slugInput.dataset.edited = 'true';
		slugInput.value = slugify(slugInput.value);
	}
</script>

<svelte:head>
	<title>{m.account_org_application_meta_title_new()}</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
	<header>
		<p class="text-sm font-medium text-muted-foreground">{m.account_org_application_eyebrow()}</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.account_org_application_new_title()}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.account_org_application_new_description()}
		</p>
	</header>

	{#if !data.canCreateOrganizationApplication}
		<Alert.Root class="mt-8">
			<CircleAlertIcon />
			<Alert.Title>{m.account_org_application_unavailable_title()}</Alert.Title>
			<Alert.Description>
				{m.account_org_application_unavailable_description()}
			</Alert.Description>
		</Alert.Root>
	{:else if data.blockingApplication}
		<Alert.Root class="mt-8">
			<CircleAlertIcon />
			<Alert.Title>{m.account_org_application_existing_title()}</Alert.Title>
			<Alert.Description class="space-y-3">
				<p>
					{m.account_org_application_existing_description({ name: data.blockingApplication.name })}
				</p>
				<Button variant="outline" href={resolve('/account/organization-applications')}
					>{m.account_org_application_view_applications()}</Button
				>
			</Alert.Description>
		</Alert.Root>
	{:else}
		<section
			class="mt-8 rounded-xl border bg-background p-6 shadow-sm"
			aria-labelledby="application-title"
		>
			<form method="POST" enctype="multipart/form-data" use:enhance class="space-y-4">
				<div class="flex items-start gap-4">
					<AvatarUpload
						name="logo"
						label={m.account_org_application_logo_label()}
						shape="square"
						fallback="ORG"
						generatedImages={generatedLogos}
					/>
					<div class="pt-1">
						<h2 id="application-title" class="text-lg font-semibold">
							{m.account_org_application_details_title()}
						</h2>
						<p class="mt-1 text-sm text-muted-foreground">
							{m.account_org_application_details_description()}
						</p>
					</div>
				</div>

				{#if form?.errorCode}
					<p class="text-sm text-destructive" role="alert">{errorMessages[form.errorCode]()}</p>
				{/if}
				<label class="grid gap-1.5 text-sm font-medium">
					{m.account_org_application_name_label()}
					<Input
						name="name"
						autocomplete="organization"
						value={form?.name ?? ''}
						oninput={updateName}
						required
					/>
				</label>

				<label class="grid gap-1.5 text-sm font-medium">
					{m.account_org_application_slug_label()}
					<Input
						name="slug"
						value={form?.slug ?? ''}
						data-edited={form?.slug ? 'true' : undefined}
						oninput={updateSlug}
						pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
						placeholder="example-organization"
						required
					/>
					<span class="font-normal text-muted-foreground"
						>{m.account_org_application_slug_hint()}</span
					>
				</label>

				<label class="grid gap-1.5 text-sm font-medium">
					{m.account_org_application_contact_label()}
					<Input type="email" value={data.contactEmail} disabled />
					<span class="font-normal text-muted-foreground"
						>{m.account_org_application_contact_hint()}</span
					>
				</label>

				<label class="grid gap-1.5 text-sm font-medium">
					{m.account_org_application_about_label()}
					<span class="font-normal text-muted-foreground"
						>{m.account_org_application_optional()}</span
					>
					<Textarea
						name="message"
						value={form?.message ?? ''}
						rows={4}
						placeholder={m.account_org_application_about_placeholder()}
					/>
				</label>

				<Button type="submit">{m.account_org_application_submit()}</Button>
			</form>
		</section>
	{/if}
</div>
