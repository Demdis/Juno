<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const cards = $derived([
		{ label: 'Users', value: data.summary.users, href: '/admin/users' },
		{ label: 'Organizations', value: data.summary.organizations, href: '/admin/organizations' },
		{ label: 'Active sessions', value: data.summary.activeSessions },
		{ label: 'Banned users', value: data.summary.bannedUsers }
	] as const);
</script>

<svelte:head>
	<title>Platform administration · Juno</title>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Platform administration</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Overview</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			Manage global users and inspect organizations across the Juno platform.
		</p>
	</header>

	<section class="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Platform summary">
		{#each cards as card (card.label)}
			{#if 'href' in card}
				<a
					class="rounded-xl border bg-background p-5 shadow-sm transition-shadow hover:shadow-md"
					href={resolve(card.href)}
				>
					<p class="text-sm font-medium text-muted-foreground">{card.label}</p>
					<p class="mt-3 text-3xl font-semibold tabular-nums">{card.value}</p>
				</a>
			{:else}
				<div class="rounded-xl border bg-background p-5 shadow-sm">
					<p class="text-sm font-medium text-muted-foreground">{card.label}</p>
					<p class="mt-3 text-3xl font-semibold tabular-nums">{card.value}</p>
				</div>
			{/if}
		{/each}
	</section>

	<section class="mt-8 rounded-xl border bg-background p-6 shadow-sm">
		<h2 class="text-lg font-semibold">Get started</h2>
		<p class="mt-1 text-sm text-muted-foreground">
			Review platform access or inspect organization ownership and membership.
		</p>
		<div class="mt-5 flex flex-wrap gap-3">
			<a
				class="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
				href={resolve('/admin/users')}>Manage users</a
			>
			<a
				class="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
				href={resolve('/admin/organizations')}>View organizations</a
			>
		</div>
	</section>
</div>
