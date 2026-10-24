<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const forgotPasswordHref = $derived(
		resolve(`/auth/forgot-password?redirectTo=${encodeURIComponent(data.redirectTo)}`)
	);
	const signUpHref = $derived(
		resolve(`/auth/sign-up?redirectTo=${encodeURIComponent(data.redirectTo)}`)
	);
	const verifyEmailHref = $derived(
		resolve(`/auth/verify-email?redirectTo=${encodeURIComponent(data.redirectTo)}`)
	);
	const developmentUsersHref = $derived(
		resolve(`/__dev/users?redirectTo=${encodeURIComponent(data.redirectTo)}`)
	);
</script>

<svelte:head>
	<title>{m.auth_sign_in_meta_title()}</title>
</svelte:head>

<section class="rounded-xl border bg-background p-6 shadow-sm">
	<header class="mb-6">
		<h1 class="text-2xl font-semibold">{m.auth_sign_in_title()}</h1>
		<p class="mt-1 text-sm text-muted-foreground">{m.auth_sign_in_description()}</p>
	</header>

	{#if data.passwordReset}
		<p class="mb-4 text-sm font-medium" role="status">
			{m.auth_sign_in_reset_success()}
		</p>
	{/if}

	{#if form?.message}
		<p class="mb-4 text-sm text-destructive" role="alert">{form.message}</p>
	{/if}

	<form method="POST" use:enhance class="space-y-4">
		<label class="grid gap-1.5 text-sm font-medium">
			{m.auth_email_label()}
			<input
				class="h-10 min-w-0 rounded-md border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
				type="email"
				name="email"
				autocomplete="email"
				value={form?.email ?? ''}
				required
			/>
		</label>

		<div class="grid gap-1.5">
			<div class="flex items-center justify-between gap-4 text-sm font-medium">
				<label for="password">{m.auth_password_label()}</label>
				<a class="font-normal underline" href={forgotPasswordHref}
					>{m.auth_sign_in_forgot_password()}</a
				>
			</div>
			<input
				id="password"
				class="h-10 min-w-0 rounded-md border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
				type="password"
				name="password"
				autocomplete="current-password"
				required
			/>
		</div>

		<Button class="w-full" type="submit">{m.auth_sign_in_action()}</Button>
	</form>

	<div class="mt-6 space-y-2 text-center text-sm text-muted-foreground">
		<p>
			{m.auth_sign_in_no_account()}
			<a class="font-medium text-foreground underline" href={signUpHref}
				>{m.auth_sign_in_create_account()}</a
			>
		</p>
		<p>
			{m.auth_sign_in_need_verification()}
			<a class="font-medium text-foreground underline" href={verifyEmailHref}
				>{m.auth_sign_in_request_verification()}</a
			>
		</p>
		{#if data.developmentLoginEnabled}
			<p class="border-t pt-4">
				<a class="font-medium text-foreground underline" href={developmentUsersHref}
					>{m.auth_development_users()}</a
				>
			</p>
		{/if}
	</div>
</section>
