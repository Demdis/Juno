<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Development users · Juno</title>
</svelte:head>

<main class="mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6">
	<header class="mb-8">
		<p class="text-sm font-medium text-destructive">Local development only</p>
		<h1 class="mt-1 text-3xl font-semibold">Users</h1>
		<p class="mt-2 text-sm text-muted-foreground">
			Inspect account, organization, participant, and active session state. Signing in creates a
			genuine, audited Better Auth session.
		</p>
	</header>

	{#if form?.message}
		<p
			class="mb-6 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm"
			role="alert"
		>
			{form.message}
		</p>
	{/if}

	<div class="grid gap-4">
		{#each data.users as user (user.id)}
			<article class="rounded-xl border bg-background p-5 shadow-sm">
				<div class="flex flex-wrap items-start justify-between gap-4">
					<div class="min-w-0">
						<h2 class="truncate text-lg font-semibold">{user.name}</h2>
						<p class="truncate text-sm text-muted-foreground">{user.email}</p>
						<p class="mt-1 break-all font-mono text-xs text-muted-foreground">{user.id}</p>
					</div>

					<form method="POST" action="?/login" use:enhance>
						<input type="hidden" name="userId" value={user.id} />
						<input type="hidden" name="redirectTo" value={data.redirectTo} />
						<button
							class="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
							type="submit">Sign in as user</button
						>
					</form>
				</div>

				<dl class="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
					<div>
						<dt class="text-muted-foreground">Platform role</dt>
						<dd class="font-medium">{user.role ?? 'user'}</dd>
					</div>
					<div>
						<dt class="text-muted-foreground">Identity</dt>
						<dd class="font-medium">{user.isAnonymous ? 'anonymous' : 'permanent'}</dd>
					</div>
					<div>
						<dt class="text-muted-foreground">Email</dt>
						<dd class="font-medium">{user.emailVerified ? 'verified' : 'unverified'}</dd>
					</div>
					<div>
						<dt class="text-muted-foreground">Status</dt>
						<dd class="font-medium">{user.banned ? 'banned' : 'active'}</dd>
					</div>
				</dl>

				<div class="mt-5 grid gap-5 lg:grid-cols-2">
					<section>
						<h3 class="text-sm font-semibold">Organizations ({user.memberships.length})</h3>
						{#if user.memberships.length === 0}
							<p class="mt-2 text-sm text-muted-foreground">No memberships.</p>
						{:else}
							<ul class="mt-2 grid gap-2">
								{#each user.memberships as membership (membership.id)}
									<li class="rounded-md bg-muted/50 p-3 text-sm">
										<p class="font-medium">
											{membership.organizationName} · {membership.role}
										</p>
										<p class="mt-1 text-xs text-muted-foreground">
											/{membership.organizationSlug} · participant
											{membership.participant?.status ?? 'not linked'}
										</p>
									</li>
								{/each}
							</ul>
						{/if}
					</section>

					<section>
						<h3 class="text-sm font-semibold">Active sessions ({user.sessions.length})</h3>
						{#if user.sessions.length === 0}
							<p class="mt-2 text-sm text-muted-foreground">No active sessions.</p>
						{:else}
							<ul class="mt-2 grid gap-2">
								{#each user.sessions as session (session.id)}
									<li class="rounded-md bg-muted/50 p-3 text-sm">
										<p class="font-medium">
											{session.developmentLogin ? 'development login' : 'normal login'}
										</p>
										<p class="mt-1 text-xs text-muted-foreground">
											expires {session.expiresAt.toLocaleString()}
										</p>
									</li>
								{/each}
							</ul>
						{/if}
					</section>
				</div>
			</article>
		{:else}
			<p class="rounded-xl border p-6 text-sm text-muted-foreground">No users yet.</p>
		{/each}
	</div>
</main>
