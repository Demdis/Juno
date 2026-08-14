<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Organizations · Platform administration · Juno</title>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Platform administration</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Organizations</h1>
		<p class="mt-2 text-sm text-muted-foreground">
			Inspect ownership and membership across {data.organizations.length} organizations.
		</p>
	</header>

	<section class="mt-8 grid gap-4 lg:grid-cols-2" aria-label="Organizations">
		{#each data.organizations as organization (organization.id)}
			<article class="rounded-xl border bg-background p-5 shadow-sm">
				<div class="flex items-start justify-between gap-4">
					<div class="min-w-0">
						<h2 class="truncate text-lg font-semibold">{organization.name}</h2>
						<p class="mt-1 font-mono text-xs text-muted-foreground">/o/{organization.slug}</p>
					</div>
					<span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
						{organization.memberCount}
						{organization.memberCount === 1 ? 'member' : 'members'}
					</span>
				</div>

				<div class="mt-5 border-t pt-4">
					<h3 class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						Administrators
					</h3>
					{#if organization.administrators.length}
						<ul class="mt-3 grid gap-2">
							{#each organization.administrators as administrator (administrator.id)}
								<li class="flex items-center justify-between gap-3 text-sm">
									<div class="min-w-0">
										<p class="truncate font-medium">{administrator.userName}</p>
										<p class="truncate text-xs text-muted-foreground">{administrator.userEmail}</p>
									</div>
									<span class="text-xs font-medium text-muted-foreground">{administrator.role}</span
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
			<p class="rounded-xl border bg-background p-6 text-sm text-muted-foreground">
				No organizations have been created yet.
			</p>
		{/each}
	</section>
</div>
