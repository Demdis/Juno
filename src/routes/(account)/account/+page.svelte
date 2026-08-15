<script lang="ts">
	import { resolve } from '$app/paths';
	import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Account · Juno</title>
</svelte:head>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Account</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Overview</h1>
		<p class="mt-2 text-sm text-muted-foreground">Manage your Juno account.</p>
	</header>

	{#if data.canCreateOrganizationApplication}
		<section class="mt-8 grid gap-4 sm:grid-cols-2" aria-label="Account actions">
			<a
				class="rounded-xl border bg-background p-5 shadow-sm transition-shadow hover:shadow-md"
				href={resolve('/account/organizations/new')}
			>
				<h2 class="font-semibold">Create an organization</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					Submit a new organization for platform review.
				</p>
			</a>
			<a
				class="rounded-xl border bg-background p-5 shadow-sm transition-shadow hover:shadow-md"
				href={resolve('/account/organization-applications')}
			>
				<ClipboardListIcon class="size-5" />
				<h2 class="mt-4 font-semibold">Organization applications</h2>
				<p class="mt-1 text-sm text-muted-foreground">Track your submitted applications.</p>
			</a>
		</section>
	{/if}
</div>
