<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Create account · Juno</title>
</svelte:head>

<section class="rounded-xl border bg-background p-6 shadow-sm">
	<header class="mb-6">
		<h1 class="text-2xl font-semibold">Create an account</h1>
		<p class="mt-1 text-sm text-muted-foreground">Use one account across your organizations.</p>
	</header>

	{#if form?.message}
		<p class="mb-4 text-sm text-destructive" role="alert">{form.message}</p>
	{/if}

	<form method="POST" use:enhance class="space-y-4">
		<label class="grid gap-1.5 text-sm font-medium">
			Name
			<input
				class="h-10 min-w-0 rounded-md border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
				name="name"
				autocomplete="name"
				value={form?.name ?? ''}
				required
			/>
		</label>

		<label class="grid gap-1.5 text-sm font-medium">
			Email
			<input
				class="h-10 min-w-0 rounded-md border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
				type="email"
				name="email"
				autocomplete="email"
				value={form?.email ?? ''}
				required
			/>
		</label>

		<label class="grid gap-1.5 text-sm font-medium">
			Password
			<input
				class="h-10 min-w-0 rounded-md border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
				type="password"
				name="password"
				autocomplete="new-password"
				minlength="8"
				required
			/>
		</label>

		<label class="grid gap-1.5 text-sm font-medium">
			Confirm password
			<input
				class="h-10 min-w-0 rounded-md border bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
				type="password"
				name="passwordConfirmation"
				autocomplete="new-password"
				minlength="8"
				required
			/>
		</label>

		<Button class="w-full" type="submit">Create account</Button>
	</form>

	<p class="mt-6 text-center text-sm text-muted-foreground">
		Already registered? <a class="font-medium text-foreground underline" href={resolve('/sign-in')}
			>Sign in</a
		>
	</p>
</section>
