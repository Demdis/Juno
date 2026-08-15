<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Alert from '$lib/components/ui/alert';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import Clock3Icon from '@lucide/svelte/icons/clock-3';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const blockingApplication = $derived(
		data.applications.find((application) => application.status !== 'approved')
	);

	const initials = (name: string) =>
		name
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase();
</script>

<svelte:head>
	<title>Your organization applications · Juno</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-sm font-medium text-muted-foreground">Organization registration</p>
			<h1 class="mt-1 text-3xl font-semibold tracking-tight">Your applications</h1>
			<p class="mt-2 text-sm text-muted-foreground">Track review and provisioning status.</p>
		</div>
		{#if data.canCreateOrganizationApplication}
			{#if blockingApplication}
				<Button variant="outline" disabled>New organization</Button>
			{:else}
				<Button variant="outline" href={resolve('/account/organizations/new')}
					>New organization</Button
				>
			{/if}
		{/if}
	</header>

	{#if blockingApplication && data.canCreateOrganizationApplication}
		<Alert.Root class="mt-6">
			<CircleAlertIcon />
			<Alert.Title>Only one unapproved application is allowed</Alert.Title>
			<Alert.Description>
				Your existing application must be approved or deleted before you can submit another.
			</Alert.Description>
		</Alert.Root>
	{/if}

	{#if form?.error}
		<p class="mt-6 text-sm text-destructive" role="alert">{form.error}</p>
	{/if}

	<section class="mt-8 grid gap-4" aria-label="Your organization applications">
		{#each data.applications as application (application.id)}
			<article class="rounded-xl border bg-background p-5 shadow-sm">
				<div class="flex items-start justify-between gap-4">
					<div class="flex min-w-0 items-center gap-3">
						{#if application.logo}
							<Avatar.Root class="size-11 shrink-0 rounded-lg border bg-muted">
								<Avatar.Image src={application.logo} alt="" class="rounded-lg object-cover" />
								<Avatar.Fallback class="rounded-lg font-medium"
									>{initials(application.name)}</Avatar.Fallback
								>
							</Avatar.Root>
						{/if}
						<h2 class="truncate text-lg font-semibold">{application.name}</h2>
					</div>
					<span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize"
						>{application.status}</span
					>
				</div>
				{#if application.decisionNote}
					<p class="mt-4 border-t pt-4 text-sm text-muted-foreground">{application.decisionNote}</p>
				{/if}
				{#if ['pending', 'rejected', 'failed'].includes(application.status)}
					<form method="POST" action="?/delete" class="mt-4 border-t pt-4">
						<input type="hidden" name="requestId" value={application.id} />
						<Button type="submit" variant="destructive" size="sm">
							<Trash2Icon />
							Delete application
						</Button>
					</form>
				{/if}
			</article>
		{:else}
			<div class="rounded-xl border bg-background p-8 text-center shadow-sm">
				<Clock3Icon class="mx-auto size-6 text-muted-foreground" />
				<h2 class="mt-3 font-semibold">No applications yet</h2>
				<p class="mt-1 text-sm text-muted-foreground">Start by creating an organization.</p>
			</div>
		{/each}
	</section>
</div>
