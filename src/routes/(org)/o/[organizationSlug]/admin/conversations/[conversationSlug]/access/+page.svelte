<script lang="ts">
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UserRoundPlusIcon from '@lucide/svelte/icons/user-round-plus';
	import { untrack } from 'svelte';
	import { Debounced } from 'runed';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';
	import {
		getConversationAccess,
		revokeConversationAccess,
		searchConversationAccessCandidates,
		setConversationAccess
	} from './access.remote';

	let { data }: { data: PageData } = $props();
	const locator = untrack(() => ({
		organizationSlug: data.organization.slug,
		conversationSlug: data.conversation.slug
	}));
	let search = $state('');
	const debouncedSearch = new Debounced(() => search, 250);
	const normalizedSearch = $derived(debouncedSearch.current.trim());
	const access = getConversationAccess(locator);
	const candidates = $derived.by(() =>
		normalizedSearch
			? searchConversationAccessCandidates({ ...locator, search: normalizedSearch })
			: null
	);
	let selectedAccess = $state<Record<string, 'viewer' | 'moderator'>>({});
	let pendingMemberId = $state<string | null>(null);

	const roleLabels = {
		viewer: m.organization_admin_role_viewer(),
		moderator: m.organization_admin_role_moderator()
	} as const;
	const initials = (name: string) =>
		name
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase();
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(new Date(value));
	const grantsByMember = $derived(
		new Map((access.current ?? []).map((grant) => [grant.memberId, grant]))
	);
	const accessLevelFor = (memberId: string) =>
		selectedAccess[memberId] ?? grantsByMember.get(memberId)?.accessLevel ?? 'viewer';

	async function saveAccess(member: { id: string; name: string }) {
		const accessLevel = accessLevelFor(member.id);
		pendingMemberId = member.id;
		try {
			const result = await setConversationAccess({
				...locator,
				memberId: member.id,
				accessLevel
			});
			await access.refresh();
			if (result.status === 'unchanged') {
				toast.info(
					m.organization_admin_access_unchanged({
						name: member.name,
						role: roleLabels[accessLevel].toLocaleLowerCase(getLocale())
					})
				);
			} else {
				toast.success(
					m.organization_admin_access_updated({
						name: member.name,
						role: roleLabels[accessLevel].toLocaleLowerCase(getLocale())
					})
				);
			}
		} catch {
			toast.error(m.organization_admin_access_set_error({ name: member.name }));
		} finally {
			pendingMemberId = null;
		}
	}

	async function removeAccess(memberId: string, name: string) {
		pendingMemberId = memberId;
		try {
			await revokeConversationAccess({ ...locator, memberId });
			await access.refresh();
			toast.success(m.organization_admin_access_removed({ name }));
		} catch {
			toast.error(m.organization_admin_access_remove_error({ name }));
		} finally {
			pendingMemberId = null;
		}
	}
</script>

<div class="mt-8 max-w-4xl">
	<header>
		<p class="text-sm font-medium text-muted-foreground">{m.organization_admin_access_title()}</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.organization_admin_access_invite()}
		</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			{m.organization_admin_access_description()}
		</p>
	</header>

	<section
		class="mt-7 overflow-hidden rounded-xl border bg-background shadow-sm"
		aria-labelledby="find-participant-title"
	>
		<div class="border-b p-5 sm:p-6">
			<h3 id="find-participant-title" class="font-semibold">
				{m.organization_admin_access_find()}
			</h3>
			<p class="mt-1 text-sm text-muted-foreground">
				{m.organization_admin_access_find_description()}
			</p>
			<label class="relative mt-4 block">
				<span class="sr-only">{m.organization_admin_access_search()}</span>
				<SearchIcon
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					type="search"
					placeholder={m.organization_admin_access_search_placeholder()}
					class="h-11 pl-9"
					bind:value={search}
				/>
			</label>
		</div>

		{#if !normalizedSearch}
			<div class="p-10 text-center text-sm text-muted-foreground">
				{m.organization_admin_access_search_empty()}
			</div>
		{:else if candidates?.loading}
			<div class="p-10 text-center text-sm text-muted-foreground">
				{m.organization_admin_access_searching()}
			</div>
		{:else if candidates?.ready && candidates.current.length}
			<div class="divide-y">
				{#each candidates.current as member (member.id)}
					<div class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:px-6">
						<div class="flex min-w-0 flex-1 items-center gap-3">
							<Avatar.Root class="size-10">
								{#if member.image}<Avatar.Image src={member.image} alt="" />{/if}
								<Avatar.Fallback>{initials(member.name)}</Avatar.Fallback>
							</Avatar.Root>
							<div class="min-w-0">
								<p class="truncate font-medium">{member.name}</p>
								<p class="truncate text-xs text-muted-foreground">{member.email}</p>
							</div>
						</div>

						<div class="flex items-center justify-between gap-3 sm:justify-end">
							<label>
								<span class="sr-only">{m.organization_admin_access_for({ name: member.name })}</span
								>
								<select
									class="h-9 rounded-md border bg-background px-3 text-sm"
									value={accessLevelFor(member.id)}
									onchange={(event) => {
										selectedAccess[member.id] = event.currentTarget.value as 'viewer' | 'moderator';
									}}
								>
									<option value="viewer">{m.organization_admin_role_viewer()}</option>
									<option value="moderator">{m.organization_admin_role_moderator()}</option>
								</select>
							</label>
							<Button
								type="button"
								size="sm"
								disabled={pendingMemberId === member.id}
								onclick={() => saveAccess(member)}
							>
								<UserRoundPlusIcon data-icon="inline-start" />
								{m.organization_admin_access_set()}
							</Button>
						</div>
					</div>
				{/each}
			</div>
		{:else if candidates?.ready}
			<div class="p-10 text-center text-sm text-muted-foreground">
				{m.organization_admin_access_no_match({ search: normalizedSearch })}
			</div>
		{/if}
	</section>

	<section class="mt-8" aria-labelledby="current-access-title">
		<div class="flex items-end justify-between gap-4">
			<div>
				<h3 id="current-access-title" class="text-lg font-semibold">
					{m.organization_admin_access_current()}
				</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					{access.current?.length === 1
						? m.organization_admin_access_count_one({ count: 1 })
						: m.organization_admin_access_count_many({ count: access.current?.length ?? 0 })}
				</p>
			</div>
		</div>

		{#if access.current?.length}
			<div class="mt-4 overflow-hidden rounded-xl border bg-background shadow-sm">
				{#each access.current as grant (grant.id)}
					<div class="flex flex-col gap-4 border-b p-5 last:border-b-0 sm:flex-row sm:items-center">
						<div class="flex min-w-0 flex-1 items-center gap-3">
							<Avatar.Root class="size-10">
								{#if grant.member?.image}<Avatar.Image src={grant.member.image} alt="" />{/if}
								<Avatar.Fallback
									>{initials(
										grant.member?.name ?? m.organization_admin_participant()
									)}</Avatar.Fallback
								>
							</Avatar.Root>
							<div class="min-w-0">
								<p class="truncate font-medium">
									{grant.member?.name ?? m.organization_admin_access_former()}
								</p>
								<p class="truncate text-xs text-muted-foreground">
									{grant.member?.email ?? grant.memberId} · {m.organization_admin_access_set_date({
										date: formatDate(grant.grantedAt)
									})}
								</p>
							</div>
						</div>
						<div class="flex items-center justify-between gap-3 sm:justify-end">
							<Badge variant="outline">
								{#if grant.accessLevel === 'moderator'}
									<ShieldCheckIcon class="mr-1 size-3" /> {m.organization_admin_role_moderator()}
								{:else}
									<EyeIcon class="mr-1 size-3" /> {m.organization_admin_role_viewer()}
								{/if}
							</Badge>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={pendingMemberId === grant.memberId}
								onclick={() =>
									removeAccess(
										grant.memberId,
										grant.member?.name ??
											m.organization_admin_participant().toLocaleLowerCase(getLocale())
									)}
							>
								{m.organization_admin_access_revoke()}
							</Button>
						</div>
					</div>
				{/each}
			</div>
		{:else if access.ready}
			<div class="mt-4 rounded-xl border border-dashed p-10 text-center">
				<EyeIcon class="mx-auto size-6 text-muted-foreground" />
				<p class="mt-3 font-medium">{m.organization_admin_access_none()}</p>
				<p class="mt-1 text-sm text-muted-foreground">
					{m.organization_admin_access_none_description()}
				</p>
			</div>
		{/if}
	</section>
</div>
