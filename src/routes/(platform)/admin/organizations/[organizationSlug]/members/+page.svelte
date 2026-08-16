<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const roles = ['admin', 'moderator', 'viewer', 'participant'] as const;
</script>

<svelte:head
	><title>{m.platform_admin_members_page_title({ organization: data.organization.name })}</title
	></svelte:head
>

<div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<a
		class="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
		href={resolve(`/admin/organizations/${data.organization.slug}`)}
		><ArrowLeftIcon class="size-4" />{data.organization.name}</a
	>
	<header class="mt-6">
		<h1 class="text-3xl font-semibold tracking-tight">{m.platform_admin_organization_members()}</h1>
		<p class="mt-2 text-sm text-muted-foreground">
			{m.platform_admin_members_description()}
		</p>
	</header>

	{#if form?.message}<p
			class="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
			role="alert"
		>
			{form.message}
		</p>{/if}

	<section class="mt-8 rounded-xl border bg-background p-5 shadow-sm" aria-labelledby="add-title">
		<h2 id="add-title" class="font-semibold">{m.platform_admin_add_registered_user()}</h2>
		<form
			method="POST"
			action="?/add"
			use:enhance
			class="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
		>
			<label class="grid gap-1.5 text-sm font-medium"
				>{m.platform_admin_user()}<select
					name="userId"
					required
					class="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
					><option value="">{m.platform_admin_select_user()}</option
					>{#each data.candidates as candidate (candidate.id)}<option value={candidate.id}
							>{candidate.name} — {candidate.email}</option
						>{/each}</select
				></label
			>
			<label class="grid gap-1.5 text-sm font-medium"
				>{m.platform_admin_role()}<select
					name="role"
					class="h-9 rounded-md border bg-transparent px-3 text-sm"
					>{#each roles as role (role)}<option value={role}
							>{role === 'admin'
								? m.platform_admin_role_admin()
								: role === 'moderator'
									? m.platform_admin_role_moderator()
									: role === 'viewer'
										? m.platform_admin_role_viewer()
										: m.platform_admin_role_participant()}</option
						>{/each}</select
				></label
			>
			<Button type="submit" class="self-end" disabled={!data.candidates.length}
				>{m.platform_admin_add_member()}</Button
			>
		</form>
		{#if !data.candidates.length}<p class="mt-3 text-xs text-muted-foreground">
				{m.platform_admin_all_users_already_members()}
			</p>{/if}
	</section>

	<div class="mt-6 overflow-hidden rounded-xl border bg-background shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[48rem] text-left text-sm">
				<thead
					class="border-b bg-muted/50 text-xs font-medium tracking-wide text-muted-foreground uppercase"
					><tr
						><th class="px-5 py-3">{m.platform_admin_registered_user()}</th><th class="px-5 py-3"
							>{m.platform_admin_role()}</th
						><th class="px-5 py-3 text-right">{m.platform_admin_action()}</th></tr
					></thead
				>
				<tbody class="divide-y">
					{#each data.organization.members as member (member.id)}
						<tr
							><td class="px-5 py-4"
								><a
									class="font-medium hover:underline"
									href={resolve(`/admin/users/${member.userId}`)}>{member.userName}</a
								>
								<p class="mt-0.5 text-xs text-muted-foreground">{member.userEmail}</p></td
							><td class="px-5 py-4"
								><form
									method="POST"
									action="?/updateRole"
									use:enhance
									class="flex items-center gap-2"
								>
									<input
										type="hidden"
										name="memberId"
										value={member.id}
									/>{#if member.role === 'owner'}<span
											class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
											>{m.platform_admin_role_owner()}</span
										>{:else}<select
											aria-label={m.platform_admin_role_for({ name: member.userName })}
											name="role"
											class="h-8 rounded-md border bg-transparent px-2 text-xs"
											>{#each roles as role (role)}<option
													value={role}
													selected={member.role === role}
													>{role === 'admin'
														? m.platform_admin_role_admin()
														: role === 'moderator'
															? m.platform_admin_role_moderator()
															: role === 'viewer'
																? m.platform_admin_role_viewer()
																: m.platform_admin_role_participant()}</option
												>{/each}</select
										><Button type="submit" size="sm" variant="outline"
											>{m.platform_admin_save()}</Button
										>{/if}
								</form></td
							><td class="px-5 py-4 text-right"
								>{#if member.role !== 'owner'}<form method="POST" action="?/remove" use:enhance>
										<input type="hidden" name="memberId" value={member.id} /><Button
											type="submit"
											size="sm"
											variant="ghost"
											class="text-destructive">{m.platform_admin_remove()}</Button
										>
									</form>{/if}</td
							></tr
						>
					{:else}<tr
							><td colspan="3" class="px-5 py-10 text-center text-muted-foreground"
								>{m.platform_admin_no_members()}</td
							></tr
						>{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
