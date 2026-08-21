<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const forgotPasswordHref = $derived(
		resolve(`/auth/forgot-password?redirectTo=${encodeURIComponent(data.redirectTo)}`)
	);
</script>

<svelte:head>
	<title>{m.auth_reset_meta_title()}</title>
</svelte:head>

<section class="rounded-xl border bg-background p-6 shadow-sm">
	<header class="mb-6">
		<h1 class="text-2xl font-semibold">{m.auth_reset_title()}</h1>
		<p class="mt-1 text-sm text-muted-foreground">{m.auth_reset_description()}</p>
	</header>

	{#if data.invalidToken}
		<div class="space-y-3 text-sm" role="alert">
			<p class="font-medium text-destructive">{m.auth_reset_invalid()}</p>
			<a class="font-medium underline" href={forgotPasswordHref}>{m.auth_reset_request_another()}</a
			>
		</div>
	{:else}
		{#if form?.message}
			<p class="mb-4 text-sm text-destructive" role="alert">{form.message}</p>
		{/if}

		<form method="POST" use:enhance class="space-y-4">
			<label class="grid gap-1.5 text-sm font-medium">
				{m.auth_reset_new_password_label()}
				<Input type="password" name="password" autocomplete="new-password" minlength={8} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.auth_reset_confirm_password_label()}
				<Input
					type="password"
					name="passwordConfirmation"
					autocomplete="new-password"
					minlength={8}
					required
				/>
			</label>
			<Button class="w-full" type="submit">{m.auth_reset_action()}</Button>
		</form>
	{/if}
</section>
