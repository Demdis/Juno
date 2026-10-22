<script lang="ts">
	import * as m from '$lib/paraglide/messages';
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
				return m.account_error_name_required();
			case 'name-too-long':
				return m.account_error_name_too_long();
			case 'avatar-required':
				return m.account_error_avatar_required();
			case 'avatar-too-large':
				return m.account_error_avatar_too_large();
			case 'avatar-type-invalid':
				return m.account_error_avatar_type_invalid();
			case 'avatar-action-invalid':
				return m.account_error_avatar_action_invalid();
			default:
				return null;
		}
	});
</script>

<svelte:head>
	<title>{m.account_settings_meta_title()}</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">{m.account_sidebar_menu_account()}</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">{m.account_nav_settings()}</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.account_settings_description()}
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
			{m.account_settings_saved()}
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
							label={m.account_profile_picture()}
							class="size-20"
						/>
					{/key}
					<p class="max-w-40 text-center text-xs text-muted-foreground">
						{m.account_profile_picture_help()}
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
						<Label for="name">{m.account_name_label()}</Label>
						<Input
							id="name"
							name="name"
							bind:value={name}
							maxlength={100}
							required
							autocomplete="name"
						/>
						<p class="text-xs text-muted-foreground">{m.account_name_hint()}</p>
					</div>

					<div class="grid gap-2">
						<Label for="email">{m.account_email_label()}</Label>
						<Input
							id="email"
							value={data.currentUser.email}
							readonly
							autocomplete="email"
							class="bg-muted/50 text-muted-foreground"
						/>
						<p class="text-xs text-muted-foreground">
							{m.account_email_hint()}
						</p>
					</div>
				</div>
			</div>

			<div class="mt-8 flex justify-end border-t pt-6">
				<Button type="submit">{m.account_save_changes()}</Button>
			</div>
		</section>
	</form>
</div>
