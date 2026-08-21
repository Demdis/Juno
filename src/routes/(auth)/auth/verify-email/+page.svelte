<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const signInHref = $derived(
		resolve(`/auth/sign-in?redirectTo=${encodeURIComponent(data.redirectTo)}`)
	);
</script>

<svelte:head>
	<title>{m.auth_verify_meta_title()}</title>
</svelte:head>

<section class="rounded-xl border bg-background p-6 shadow-sm">
	<header class="mb-6">
		<h1 class="text-2xl font-semibold">{m.auth_verify_title()}</h1>
		<p class="mt-1 text-sm text-muted-foreground">
			{m.auth_verify_description()}
		</p>
	</header>

	{#if form?.requested}
		<div class="space-y-3 text-sm" role="status">
			<p class="font-medium">{m.auth_check_inbox()}</p>
			<p class="text-muted-foreground">
				{m.auth_verify_requested()}
			</p>
			<a class="font-medium underline" href={signInHref}>{m.auth_return_to_sign_in()}</a>
		</div>
	{:else}
		{#if form?.message}
			<p class="mb-4 text-sm text-destructive" role="alert">{form.message}</p>
		{/if}

		<form method="POST" use:enhance class="space-y-4">
			<label class="grid gap-1.5 text-sm font-medium">
				{m.auth_email_label()}
				<Input type="email" name="email" autocomplete="email" required />
			</label>
			<Button class="w-full" type="submit">{m.auth_verify_action()}</Button>
		</form>
	{/if}
</section>
