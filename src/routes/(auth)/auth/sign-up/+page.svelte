<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const signInHref = $derived(
		resolve(`/auth/sign-in?redirectTo=${encodeURIComponent(data.redirectTo)}`)
	);
</script>

<svelte:head>
	<title
		>{data.isInitialSetup ? m.auth_sign_up_meta_initial() : m.auth_sign_up_meta_standard()}</title
	>
</svelte:head>

<section class="rounded-xl border bg-background p-6 shadow-sm">
	<header class="mb-6">
		{#if data.isInitialSetup}
			<div
				class="mb-5 flex size-11 items-center justify-center rounded-lg bg-primary text-primary-foreground"
			>
				<ShieldCheckIcon class="size-6" />
			</div>
			<p class="mb-1 text-sm font-medium text-muted-foreground">{m.auth_sign_up_initial_label()}</p>
			<h1 class="text-2xl font-semibold">{m.auth_sign_up_initial_title()}</h1>
			<p class="mt-2 text-sm text-muted-foreground">
				{m.auth_sign_up_initial_description()}
			</p>
		{:else}
			<h1 class="text-2xl font-semibold">{m.auth_sign_up_title()}</h1>
			<p class="mt-1 text-sm text-muted-foreground">{m.auth_sign_up_description()}</p>
		{/if}
	</header>

	{#if form?.verificationSent}
		<div class="space-y-3 text-sm" role="status">
			<p class="font-medium">{m.auth_check_inbox()}</p>
			<p class="text-muted-foreground">
				{m.auth_sign_up_verification_sent()}
			</p>
			<a class="font-medium underline" href={signInHref}>{m.auth_return_to_sign_in()}</a>
		</div>
	{:else}
		{#if form?.message}
			<p class="mb-4 text-sm text-destructive" role="alert">{form.message}</p>
		{/if}

		<form method="POST" use:enhance class="space-y-4">
			<label class="grid gap-1.5 text-sm font-medium">
				{m.auth_sign_up_name_label()}
				<Input name="name" autocomplete="name" value={form?.name ?? ''} required />
			</label>

			<label class="grid gap-1.5 text-sm font-medium">
				{m.auth_email_label()}
				<Input type="email" name="email" autocomplete="email" value={form?.email ?? ''} required />
			</label>

			<label class="grid gap-1.5 text-sm font-medium">
				{m.auth_password_label()}
				<Input type="password" name="password" autocomplete="new-password" minlength={8} required />
			</label>

			<label class="grid gap-1.5 text-sm font-medium">
				{m.auth_sign_up_confirm_password_label()}
				<Input
					type="password"
					name="passwordConfirmation"
					autocomplete="new-password"
					minlength={8}
					required
				/>
			</label>

			<Button class="w-full" type="submit">
				{data.isInitialSetup ? m.auth_sign_up_initial_action() : m.auth_sign_up_action()}
			</Button>
		</form>

		{#if !data.isInitialSetup}
			<p class="mt-6 text-center text-sm text-muted-foreground">
				{m.auth_sign_up_already_registered()}
				<a class="font-medium text-foreground underline" href={signInHref}
					>{m.auth_sign_up_sign_in()}</a
				>
			</p>
		{/if}
	{/if}
</section>
