<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '$lib/components/ui/button';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Users · Platform administration · Juno</title>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Platform administration</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Users</h1>
		<p class="mt-2 text-sm text-muted-foreground">
			Manage platform access and account status for {data.users.length} users.
		</p>
	</header>

	{#if form?.message}
		<p
			class="mt-6 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm"
			role="alert"
		>
			{form.message}
		</p>
	{/if}

	<div class="mt-8 overflow-hidden rounded-xl border bg-background shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[56rem] text-left text-sm">
				<thead
					class="border-b bg-muted/50 text-xs font-medium tracking-wide text-muted-foreground uppercase"
				>
					<tr>
						<th class="px-4 py-3">User</th>
						<th class="px-4 py-3">Platform role</th>
						<th class="px-4 py-3">Organizations</th>
						<th class="px-4 py-3">Status</th>
						<th class="px-4 py-3 text-right">Actions</th>
					</tr>
				</thead>
				<tbody class="divide-y">
					{#each data.users as user (user.id)}
						<tr class="align-top">
							<td class="px-4 py-4">
								<div class="font-medium">{user.name}</div>
								<div class="mt-0.5 text-xs whitespace-nowrap text-muted-foreground">
									{user.email}
								</div>
								<div class="mt-1 text-xs text-muted-foreground">
									{user.isAnonymous
										? 'Anonymous identity'
										: user.emailVerified
											? 'Verified email'
											: 'Unverified email'}
								</div>
							</td>
							<td class="px-4 py-4">
								<div class="flex items-center gap-2">
									<span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
										{user.role?.split(',').includes('platformAdmin') ? 'Platform admin' : 'User'}
									</span>
									{#if user.role?.split(',').includes('organizationApplicant')}
										<span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
											Organization applicant
										</span>
									{/if}
									{#if user.isRootAdministrator}
										<span class="text-xs font-medium text-muted-foreground">Root</span>
									{/if}
								</div>
							</td>
							<td class="px-4 py-4">
								{#if user.memberships.length}
									<ul class="grid gap-1 whitespace-nowrap">
										{#each user.memberships.slice(0, 3) as membership (membership.id)}
											<li>
												{membership.organizationName}
												<span class="text-muted-foreground">· {membership.role}</span>
											</li>
										{/each}
									</ul>
								{:else}
									<span class="text-muted-foreground">None</span>
								{/if}
							</td>
							<td class="px-4 py-4">
								<span
									class={user.banned
										? 'font-medium text-destructive'
										: 'font-medium text-foreground'}
								>
									{user.banned ? 'Banned' : 'Active'}
								</span>
								{#if user.banReason}<p class="mt-1 max-w-48 text-xs text-muted-foreground">
										{user.banReason}
									</p>{/if}
							</td>
							<td class="px-4 py-4">
								<div class="flex justify-end gap-2 whitespace-nowrap">
									{#if !user.isRootAdministrator}
										<form method="POST" action="?/setRole" use:enhance>
											<input type="hidden" name="userId" value={user.id} />
											<input
												type="hidden"
												name="role"
												value={user.role?.split(',').includes('platformAdmin')
													? 'user'
													: 'platformAdmin'}
											/>
											<button
												class="h-8 rounded-md border px-2.5 text-xs font-medium hover:bg-muted"
												type="submit"
											>
												{user.role?.split(',').includes('platformAdmin')
													? 'Remove admin'
													: 'Make admin'}
											</button>
										</form>
										{#if !user.isAnonymous}
											<form method="POST" action="?/setOrganizationApplicationAccess" use:enhance>
												<input type="hidden" name="userId" value={user.id} />
												<input
													type="hidden"
													name="enabled"
													value={user.role?.split(',').includes('organizationApplicant')
														? 'false'
														: 'true'}
												/>
												<Button type="submit" variant="outline" size="sm">
													{user.role?.split(',').includes('organizationApplicant')
														? 'Revoke applications'
														: 'Allow applications'}
												</Button>
											</form>
										{/if}
										{#if user.banned}
											<form method="POST" action="?/unban" use:enhance>
												<input type="hidden" name="userId" value={user.id} />
												<button
													class="h-8 rounded-md border px-2.5 text-xs font-medium hover:bg-muted"
													type="submit">Unban</button
												>
											</form>
										{:else}
											<form method="POST" action="?/ban" use:enhance>
												<input type="hidden" name="userId" value={user.id} />
												<button
													class="h-8 rounded-md bg-destructive/10 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/20"
													type="submit">Ban</button
												>
											</form>
										{/if}
									{/if}
								</div>
							</td>
						</tr>
					{:else}
						<tr
							><td class="px-4 py-8 text-center text-muted-foreground" colspan="5"
								>No users found.</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
