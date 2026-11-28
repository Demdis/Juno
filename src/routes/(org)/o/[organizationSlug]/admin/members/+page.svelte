<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Table from '$lib/components/ui/table';
	import { resolveAvatarSeed } from '$lib/avatar/seed';
	import UserAvatar from '$lib/components/user-avatar.svelte';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import type { PageProps } from './$types';
	import InvitationsPanel from './invitations-panel.svelte';

	let { data, form }: PageProps = $props();
	const roleLabels: Record<string, string> = {
		owner: m.organization_admin_role_owner(),
		admin: m.organization_admin_role_admin(),
		moderator: m.organization_admin_role_moderator(),
		viewer: m.organization_admin_role_viewer(),
		participant: m.organization_admin_role_participant()
	};
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(new Date(value));
</script>

<svelte:head>
	<title
		>{m.organization_admin_meta_title({
			section: m.organization_admin_members_title(),
			organization: data.organization.name
		})}</title
	>
</svelte:head>

<div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_admin_chrome_description()}
		</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.organization_admin_members_title()}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.organization_admin_members_description()}
		</p>
	</header>

	{#if form?.message}
		<p
			class="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			{form.message}
		</p>
	{:else if form?.success}
		<p
			class="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900"
			role="status"
		>
			{m.organization_admin_member_updated()}
		</p>
	{/if}

	{#key data.organization.id}
		<InvitationsPanel organizationSlug={data.organization.slug} invitations={data.invitations} />
	{/key}

	<div class="mt-8 overflow-hidden rounded-xl border bg-background shadow-sm">
		<Table.Root>
			<Table.Header class="bg-muted/50">
				<Table.Row>
					<Table.Head>{m.organization_admin_table_member()}</Table.Head>
					<Table.Head>{m.organization_admin_table_current_role()}</Table.Head>
					<Table.Head>{m.organization_admin_table_joined()}</Table.Head>
					<Table.Head class="text-right">{m.organization_admin_table_access()}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each data.members as member (member.id)}
					<Table.Row>
						<Table.Cell>
							<div class="flex items-center gap-3">
								<UserAvatar
									seed={resolveAvatarSeed({ id: member.userId, avatarSeed: member.avatarSeed })}
									image={member.image}
									class="size-9"
								/>
								<div class="min-w-0">
									<p class="truncate font-medium">{member.name}</p>
									<p class="truncate text-xs text-muted-foreground">{member.email}</p>
								</div>
							</div>
						</Table.Cell>
						<Table.Cell
							><Badge variant="outline">{roleLabels[member.role] ?? member.role}</Badge></Table.Cell
						>
						<Table.Cell class="text-muted-foreground">{formatDate(member.createdAt)}</Table.Cell>
						<Table.Cell>
							{#if member.role === 'owner'}
								<p class="text-right text-sm text-muted-foreground">
									{m.organization_admin_role_managed_owner()}
								</p>
							{:else if member.userId === data.currentUser.id}
								<p class="text-right text-sm text-muted-foreground">
									{m.organization_admin_role_yours()}
								</p>
							{:else}
								<form method="POST" action="?/updateRole" class="flex justify-end gap-2">
									<input type="hidden" name="memberId" value={member.id} />
									<label>
										<span class="sr-only"
											>{m.organization_admin_role_for({ name: member.name })}</span
										>
										<select
											name="role"
											class="h-9 rounded-md border bg-background px-3 text-sm"
											value={member.role}
										>
											<option value="viewer">{m.organization_admin_role_viewer()}</option>
											<option value="moderator">{m.organization_admin_role_moderator()}</option>
											<option value="admin">{m.organization_admin_role_admin()}</option>
											<option value="participant"
												>{m.organization_admin_role_participant_only()}</option
											>
										</select>
									</label>
									<Button type="submit" variant="outline" size="sm"
										>{m.organization_admin_save()}</Button
									>
								</form>
							{/if}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</div>
