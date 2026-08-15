<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import AvatarUpload from '$lib/components/avatar-upload.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const generatedLogos = $derived([
		{
			url: `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(`${data.contactEmail}-one`)}`,
			alt: 'Generated geometric logo'
		},
		{
			url: `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(`${data.contactEmail}-two`)}`,
			alt: 'Generated identicon logo'
		},
		{
			url: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(data.contactEmail)}`,
			alt: 'Generated initials logo'
		}
	]);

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
	<title>Register an organization · Juno</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Organization registration</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Create an organization</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			Tell us about your organization. A platform administrator will review the application before
			the organization is created.
		</p>
	</header>

	{#if !data.canCreateOrganizationApplication}
		<Alert.Root class="mt-8">
			<CircleAlertIcon />
			<Alert.Title>Organization applications are not available</Alert.Title>
			<Alert.Description>
				Your account does not currently have access to create organization applications.
			</Alert.Description>
		</Alert.Root>
	{:else if data.blockingApplication}
		<Alert.Root class="mt-8">
			<CircleAlertIcon />
			<Alert.Title>You already have an organization application</Alert.Title>
			<Alert.Description class="space-y-3">
				<p>
					Your application for {data.blockingApplication.name} must be approved or deleted before you
					can submit another.
				</p>
				<Button variant="outline" href={resolve('/account/organization-applications')}
					>View your applications</Button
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
						label="Organization logo"
						shape="square"
						fallback="ORG"
						generatedImages={generatedLogos}
					/>
					<div class="pt-1">
						<h2 id="application-title" class="text-lg font-semibold">Organization details</h2>
						<p class="mt-1 text-sm text-muted-foreground">
							You will become the owner after approval.
						</p>
					</div>
				</div>

				{#if form?.error}
					<p class="text-sm text-destructive" role="alert">{form.error}</p>
				{/if}
				<label class="grid gap-1.5 text-sm font-medium">
					Organization name
					<Input
						name="name"
						autocomplete="organization"
						value={form?.name ?? ''}
						oninput={updateName}
						required
					/>
				</label>

				<label class="grid gap-1.5 text-sm font-medium">
					URL slug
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
						>Lowercase letters, numbers, and hyphens.</span
					>
				</label>

				<label class="grid gap-1.5 text-sm font-medium">
					Contact email
					<Input type="email" value={data.contactEmail} disabled />
					<span class="font-normal text-muted-foreground"
						>Uses the email of your signed-in account.</span
					>
				</label>

				<label class="grid gap-1.5 text-sm font-medium">
					About the organization <span class="font-normal text-muted-foreground">(optional)</span>
					<Textarea
						name="message"
						value={form?.message ?? ''}
						rows={4}
						placeholder="What will your organization use Juno for?"
					/>
				</label>

				<Button type="submit">Submit for review</Button>
			</form>
		</section>
	{/if}
</div>
