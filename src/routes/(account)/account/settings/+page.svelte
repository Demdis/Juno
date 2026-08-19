<script lang="ts">
	import { resolveAvatarSeed } from '$lib/avatar/seed';
	import UserAvatar from '$lib/components/user-avatar.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let name = $state(form?.name ?? data.currentUser.name);
	const avatarKey = $derived(
		`${data.currentUser.image ?? ''}:${resolveAvatarSeed(data.currentUser)}:${form?.success === true}`
	);
	const errorMessage = $derived.by(() => {
		switch (form?.error) {
			case 'name-required':
				return 'Enter your name.';
			case 'name-too-long':
				return 'Name must be 100 characters or fewer.';
			case 'avatar-required':
				return 'Choose a picture to upload.';
			case 'avatar-too-large':
				return 'Pictures must be smaller than 2 MB.';
			case 'avatar-type-invalid':
				return 'Use a PNG, JPEG, or WebP picture.';
			case 'avatar-action-invalid':
				return 'That picture change could not be applied.';
			default:
				return null;
		}
	});
</script>

<svelte:head>
	<title>Settings · Juno</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Account</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Settings</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			Your name, picture, and the email you use to sign in.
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
			Your profile has been saved.
		</p>
	{/if}

	<form method="POST" enctype="multipart/form-data" class="mt-8">
		<section class="rounded-xl border bg-card p-6 shadow-sm" aria-labelledby="profile-heading">
			<div class="flex flex-col gap-6 sm:flex-row sm:items-start">
				<div class="flex flex-col items-center gap-3 sm:w-40 sm:shrink-0">
					{#key avatarKey}
						<UserAvatar
							seed={resolveAvatarSeed(data.currentUser)}
							image={data.currentUser.image}
							isModifiable
							label="Profile picture"
							class="size-20"
						/>
					{/key}
					<p class="max-w-40 text-center text-xs text-muted-foreground">
						Click to upload, regenerate, or remove your picture.
					</p>
				</div>

				<div class="min-w-0 flex-1 space-y-5">
					<div>
						<h2 id="profile-heading" class="text-lg font-semibold tracking-tight">
							{name}
						</h2>
						<p class="mt-1 text-sm text-muted-foreground">{data.currentUser.email}</p>
					</div>

					<div class="grid gap-2">
						<Label for="name">Name</Label>
						<Input
							id="name"
							name="name"
							bind:value={name}
							maxlength={100}
							required
							autocomplete="name"
						/>
						<p class="text-xs text-muted-foreground">Shown on your account and in organizations.</p>
					</div>

					<div class="grid gap-2">
						<Label for="email">Email</Label>
						<Input
							id="email"
							value={data.currentUser.email}
							readonly
							autocomplete="email"
							class="bg-muted/50 text-muted-foreground"
						/>
						<p class="text-xs text-muted-foreground">
							Used to sign in. Email cannot be changed yet.
						</p>
					</div>
				</div>
			</div>

			<div class="mt-8 flex justify-end border-t pt-6">
				<Button type="submit">Save changes</Button>
			</div>
		</section>
	</form>
</div>
