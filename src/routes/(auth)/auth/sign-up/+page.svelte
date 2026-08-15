<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.isInitialSetup ? 'Set up Juno' : 'Create account'} · Juno</title>
</svelte:head>

<section class="rounded-xl border bg-background p-6 shadow-sm">
	<header class="mb-6">
		{#if data.isInitialSetup}
			<div
				class="mb-5 flex size-11 items-center justify-center rounded-lg bg-primary text-primary-foreground"
			>
				<ShieldCheckIcon class="size-6" />
			</div>
			<p class="mb-1 text-sm font-medium text-muted-foreground">Initial setup</p>
			<h1 class="text-2xl font-semibold">Create the administrator</h1>
			<p class="mt-2 text-sm text-muted-foreground">
				This is the first Juno account. It will become the root platform administrator and can
				manage users and organizations.
			</p>
		{:else}
			<h1 class="text-2xl font-semibold">Create an account</h1>
			<p class="mt-1 text-sm text-muted-foreground">Use one account across your organizations.</p>
		{/if}
	</header>

	{#if form?.message}
		<p class="mb-4 text-sm text-destructive" role="alert">{form.message}</p>
	{/if}

	<form method="POST" use:enhance class="space-y-4">
		<label class="grid gap-1.5 text-sm font-medium">
			Name
			<Input name="name" autocomplete="name" value={form?.name ?? ''} required />
		</label>

		<label class="grid gap-1.5 text-sm font-medium">
			Email
			<Input type="email" name="email" autocomplete="email" value={form?.email ?? ''} required />
		</label>

		<label class="grid gap-1.5 text-sm font-medium">
			Password
			<Input type="password" name="password" autocomplete="new-password" minlength={8} required />
		</label>

		<label class="grid gap-1.5 text-sm font-medium">
			Confirm password
			<Input
				type="password"
				name="passwordConfirmation"
				autocomplete="new-password"
				minlength={8}
				required
			/>
		</label>

		<Button class="w-full" type="submit">
			{data.isInitialSetup ? 'Create administrator account' : 'Create account'}
		</Button>
	</form>

	{#if !data.isInitialSetup}
		<p class="mt-6 text-center text-sm text-muted-foreground">
			Already registered? <a
				class="font-medium text-foreground underline"
				href={resolve('/auth/sign-in')}>Sign in</a
			>
		</p>
	{/if}
</section>
