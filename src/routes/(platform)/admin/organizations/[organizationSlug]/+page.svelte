<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const roleLabel = (role: string) =>
		role === 'owner'
			? m.platform_admin_role_owner()
			: role === 'admin'
				? m.platform_admin_role_admin()
				: role === 'moderator'
					? m.platform_admin_role_moderator()
					: role === 'viewer'
						? m.platform_admin_role_viewer()
						: m.platform_admin_role_participant();

	const metrics = $derived([
		{ label: m.platform_admin_members(), value: data.organization.memberCount },
		{ label: m.platform_admin_conversations(), value: data.organization.conversationCount },
		{ label: m.platform_admin_statements(), value: data.organization.statementCount },
		{ label: m.platform_admin_votes(), value: data.organization.voteCount }
	]);
</script>

<svelte:head><title>{data.organization.name} · Organizations · Juno</title></svelte:head>

<div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<a
		class="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
		href={resolve('/admin/organizations')}
		><ArrowLeftIcon class="size-4" />{m.platform_admin_all_organizations()}</a
	>
	<header class="mt-6 flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 class="text-3xl font-semibold tracking-tight">{data.organization.name}</h1>
			<p class="mt-2 text-sm text-muted-foreground">/o/{data.organization.slug}</p>
		</div>
		<Button href={`/o/${data.organization.slug}/admin`} variant="outline"
			>{m.platform_admin_open_workspace()}</Button
		>
	</header>

	<section
		class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
		aria-label={m.platform_admin_organization_totals()}
	>
		{#each metrics as metric (metric.label)}<div
				class="rounded-xl border bg-background p-5 shadow-sm"
			>
				<p class="text-sm text-muted-foreground">{metric.label}</p>
				<p class="mt-3 text-3xl font-semibold tabular-nums">{metric.value}</p>
			</div>{/each}
	</section>

	<section
		class="mt-8 overflow-hidden rounded-xl border bg-background shadow-sm"
		aria-labelledby="members-title"
	>
		<div class="flex items-center justify-between gap-4 border-b px-6 py-5">
			<div>
				<h2 id="members-title" class="text-lg font-semibold">
					{m.platform_admin_organization_members()}
				</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					{m.platform_admin_organization_members_description()}
				</p>
			</div>
			<Button href={`/admin/organizations/${data.organization.slug}/members`} variant="outline"
				>{m.platform_admin_manage_members()}</Button
			>
		</div>
		<div class="divide-y">
			{#each data.organization.members.slice(0, 6) as member (member.id)}
				<a
					class="flex items-center gap-4 px-6 py-4 hover:bg-muted/30"
					href={resolve(`/admin/users/${member.userId}`)}
					><span class="min-w-0 flex-1"
						><span class="block truncate font-medium">{member.userName}</span><span
							class="text-xs text-muted-foreground">{member.userEmail}</span
						></span
					><span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
						>{roleLabel(member.role)}</span
					><ChevronRightIcon class="size-4 text-muted-foreground" /></a
				>
			{:else}<p class="px-6 py-10 text-center text-sm text-muted-foreground">
					{m.platform_admin_no_registered_members()}
				</p>{/each}
		</div>
	</section>
</div>
