<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Organizations · Platform administration · Juno</title>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Platform administration</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Organizations</h1>
		<p class="mt-2 text-sm text-muted-foreground">
			Create organizations and inspect ownership and membership across the platform.
		</p>
	</header>

	{#if data.createdSlug}
		<p
			class="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900"
			role="status"
		>
			Organization <span class="font-medium">{data.createdSlug}</span> was created and provisioned.
		</p>
	{/if}

	<section
		class="mt-8 rounded-xl border bg-background p-6 shadow-sm"
		aria-labelledby="create-title"
	>
		<div class="flex items-start gap-3">
			<span
				class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
			>
				<Building2Icon class="size-5" />
			</span>
			<div>
				<h2 id="create-title" class="text-lg font-semibold">Create organization</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					The owner must already have a permanent Juno account. Creation provisions both
					organization databases.
				</p>
			</div>
		</div>

		{#if form?.message}
			<p class="mt-5 text-sm text-destructive" role="alert">{form.message}</p>
		{/if}

		<form method="POST" action="?/create" use:enhance class="mt-6 grid gap-4 md:grid-cols-3">
			<label class="grid gap-1.5 text-sm font-medium">
				Organization name
				<Input name="name" autocomplete="organization" value={form?.name ?? ''} required />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				URL slug
				<Input
					name="slug"
					value={form?.slug ?? ''}
					pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
					placeholder="example-organization"
					required
				/>
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				Owner email
				<Input
					type="email"
					name="ownerEmail"
					autocomplete="email"
					value={form?.ownerEmail ?? ''}
					required
				/>
			</label>
			<div class="md:col-span-3">
				<Button type="submit">Create organization</Button>
			</div>
		</form>
	</section>

	<section class="mt-8" aria-labelledby="organization-list-title">
		<div class="flex items-baseline justify-between gap-4">
			<h2 id="organization-list-title" class="text-lg font-semibold">Existing organizations</h2>
			<p class="text-sm text-muted-foreground">{data.organizations.length} total</p>
		</div>

		<div class="mt-4 grid gap-4 lg:grid-cols-2">
			{#each data.organizations as organization (organization.id)}
				<article class="rounded-xl border bg-background p-5 shadow-sm">
					<div class="flex items-start justify-between gap-4">
						<div class="min-w-0">
							<h3 class="truncate text-lg font-semibold">{organization.name}</h3>
							<p class="mt-1 font-mono text-xs text-muted-foreground">/o/{organization.slug}</p>
						</div>
						<span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
							{organization.memberCount}
							{organization.memberCount === 1 ? 'member' : 'members'}
						</span>
					</div>

					<div class="mt-5 border-t pt-4">
						<h4 class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
							Administrators
						</h4>
						{#if organization.administrators.length}
							<ul class="mt-3 grid gap-2">
								{#each organization.administrators as administrator (administrator.id)}
									<li class="flex items-center justify-between gap-3 text-sm">
										<div class="min-w-0">
											<p class="truncate font-medium">{administrator.userName}</p>
											<p class="truncate text-xs text-muted-foreground">
												{administrator.userEmail}
											</p>
										</div>
										<span class="text-xs font-medium text-muted-foreground"
											>{administrator.role}</span
										>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="mt-3 text-sm text-muted-foreground">No owner or administrator assigned.</p>
						{/if}
					</div>
				</article>
			{:else}
				<p class="rounded-xl border bg-background p-6 text-sm text-muted-foreground lg:col-span-2">
					No organizations have been created yet.
				</p>
			{/each}
		</div>
	</section>
</div>
