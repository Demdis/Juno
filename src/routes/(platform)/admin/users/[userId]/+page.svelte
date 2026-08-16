<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import Building2Icon from '@lucide/svelte/icons/building-2';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const isPlatformAdmin = $derived(data.user.role?.split(',').includes('platformAdmin') ?? false);
	const canRequestOrganizations = $derived(
		data.user.role?.split(',').includes('organizationApplicant') ?? false
	);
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

	const formatDate = (value: Date | string | null) =>
		value
			? new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
					new Date(value)
				)
			: m.platform_admin_never();
</script>

<svelte:head
	><title>{data.user.name} · {m.platform_admin_registered_users()} · Juno</title></svelte:head
>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<a
		class="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
		href={resolve('/admin/users')}
		><ArrowLeftIcon class="size-4" />{m.platform_admin_all_registered_users()}</a
	>
	<header class="mt-6 flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 class="text-3xl font-semibold tracking-tight">{data.user.name}</h1>
			<p class="mt-2 text-sm text-muted-foreground">{data.user.email}</p>
		</div>
		{#if data.user.banned}<span
				class="rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive"
				>{m.platform_admin_sign_in_disabled()}</span
			>{/if}
	</header>

	{#if form?.message}<p
			class="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
			role="alert"
		>
			{form.message}
		</p>{/if}

	<div class="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem]">
		<section class="rounded-xl border bg-background shadow-sm" aria-labelledby="memberships-title">
			<div class="border-b px-6 py-5">
				<h2 id="memberships-title" class="text-lg font-semibold">
					{m.platform_admin_user_memberships()}
				</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					{m.platform_admin_user_memberships_description()}
				</p>
			</div>
			<div class="divide-y">
				{#each data.user.memberships as membership (membership.id)}
					<a
						class="flex items-center gap-4 px-6 py-4 hover:bg-muted/30"
						href={resolve(`/admin/organizations/${membership.organizationSlug}`)}
					>
						<span class="flex size-9 items-center justify-center rounded-lg bg-muted"
							><Building2Icon class="size-4" /></span
						>
						<span class="min-w-0 flex-1"
							><span class="block truncate font-medium">{membership.organizationName}</span><span
								class="text-xs text-muted-foreground">{roleLabel(membership.role)}</span
							></span
						>
					</a>
				{:else}<p class="px-6 py-10 text-center text-sm text-muted-foreground">
						{m.platform_admin_user_no_membership()}
					</p>{/each}
			</div>
		</section>

		<aside class="grid content-start gap-6">
			<section class="rounded-xl border bg-background p-5 shadow-sm">
				<h2 class="font-semibold">{m.platform_admin_account()}</h2>
				<dl class="mt-4 grid gap-3 text-sm">
					<div class="flex justify-between gap-4">
						<dt class="text-muted-foreground">{m.platform_admin_email()}</dt>
						<dd>
							{data.user.emailVerified
								? m.platform_admin_verified()
								: m.platform_admin_unverified()}
						</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-muted-foreground">{m.platform_admin_last_sign_in()}</dt>
						<dd class="text-right">{formatDate(data.user.lastSignInAt)}</dd>
					</div>
					<div class="flex justify-between gap-4">
						<dt class="text-muted-foreground">{m.platform_admin_created()}</dt>
						<dd>{formatDate(data.user.createdAt)}</dd>
					</div>
				</dl>
				<form method="POST" action="?/setBan" use:enhance class="mt-5 border-t pt-5">
					<input type="hidden" name="banned" value={data.user.banned ? 'false' : 'true'} />
					<Button
						type="submit"
						variant={data.user.banned ? 'outline' : 'destructive'}
						class="w-full"
						>{data.user.banned
							? m.platform_admin_restore_sign_in()
							: m.platform_admin_disable_sign_in()}</Button
					>
				</form>
			</section>

			<section class="rounded-xl border bg-background p-5 shadow-sm">
				<h2 class="font-semibold">{m.platform_admin_platform_access()}</h2>
				<form method="POST" action="?/setRole" use:enhance class="mt-4">
					<input type="hidden" name="role" value={isPlatformAdmin ? 'user' : 'platformAdmin'} />
					<Button
						type="submit"
						variant="outline"
						class="w-full"
						disabled={data.user.isRootAdministrator}
						>{isPlatformAdmin
							? m.platform_admin_remove_admin()
							: m.platform_admin_make_admin()}</Button
					>
				</form>
				<form method="POST" action="?/setApplicationAccess" use:enhance class="mt-2">
					<input type="hidden" name="enabled" value={canRequestOrganizations ? 'false' : 'true'} />
					<Button type="submit" variant="outline" class="w-full"
						>{canRequestOrganizations
							? m.platform_admin_revoke_request_access()
							: m.platform_admin_allow_requests()}</Button
					>
				</form>
			</section>
		</aside>
	</div>
</div>
