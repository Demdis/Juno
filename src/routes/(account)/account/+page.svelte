<script lang="ts">
	import { resolve } from '$app/paths';
	import { resolveAvatarSeed } from '$lib/avatar/seed';
	import { Button } from '$lib/components/ui/button';
	import UserAvatar from '$lib/components/user-avatar.svelte';
	import * as m from '$lib/paraglide/messages';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.account_meta_title()}</title>
</svelte:head>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">{m.account_sidebar_menu_account()}</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">{m.account_overview_title()}</h1>
		<p class="mt-2 text-sm text-muted-foreground">{m.account_overview_description()}</p>
	</header>

	<section
		class="mt-8 rounded-xl border bg-background p-5 shadow-sm"
		aria-labelledby="profile-heading"
	>
		<div class="flex flex-col gap-4 sm:flex-row sm:items-center">
			<UserAvatar
				seed={resolveAvatarSeed(data.currentUser)}
				image={data.currentUser.image}
				class="size-16"
			/>
			<div class="min-w-0 flex-1">
				<h2 id="profile-heading" class="truncate font-semibold">{data.currentUser.name}</h2>
				<p class="mt-1 truncate text-sm text-muted-foreground">{data.currentUser.email}</p>
			</div>
			<Button href={resolve('/account/settings')} variant="outline"
				>{m.account_edit_profile()}</Button
			>
		</div>
	</section>

	{#if data.accountOrganizations.length > 0}
		<section class="mt-8" aria-labelledby="account-organizations-heading">
			<h2 id="account-organizations-heading" class="text-xl font-semibold tracking-tight">
				{m.account_organizations_title()}
			</h2>
			<p class="mt-1 text-sm text-muted-foreground">{m.account_organizations_description()}</p>
			<ul class="mt-4 divide-y overflow-hidden rounded-xl border bg-background shadow-sm">
				{#each data.accountOrganizations as organization (organization.id)}
					<li class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
						<h3 class="min-w-0 truncate font-medium">{organization.name}</h3>
						{#if organization.destination}
							<Button href={resolve(organization.destination)} variant="outline">
								{m.account_open_workspace()}
								<ArrowRightIcon class="size-4" aria-hidden="true" />
							</Button>
						{:else}
							<p class="text-sm text-muted-foreground">{m.account_member_no_workspace()}</p>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="mt-8" aria-labelledby="conversation-history-heading">
		<div>
			<h2 id="conversation-history-heading" class="text-xl font-semibold tracking-tight">
				{m.account_history_title()}
			</h2>
			<p class="mt-1 text-sm text-muted-foreground">{m.account_history_description()}</p>
		</div>

		{#if data.conversations.length > 0}
			<ul class="mt-4 divide-y overflow-hidden rounded-xl border bg-background shadow-sm">
				{#each data.conversations as item (`${item.organization.slug}:${item.conversation.slug}`)}
					<li>
						<a
							class="group flex items-center gap-4 p-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:p-5"
							href={resolve(`/o/${item.organization.slug}/c/${item.conversation.slug}`)}
						>
							<div class="min-w-0 flex-1">
								<p class="truncate text-sm text-muted-foreground">{item.organization.name}</p>
								<h3 class="mt-1 truncate font-medium">{item.conversation.title}</h3>
							</div>
							<span
								class="inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-medium"
								class:border-green-200={item.conversation.status === 'open'}
								class:bg-green-50={item.conversation.status === 'open'}
								class:text-green-800={item.conversation.status === 'open'}
							>
								{item.conversation.status === 'open'
									? m.account_history_open()
									: m.account_history_closed()}
							</span>
							<ArrowRightIcon
								class="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
								aria-hidden="true"
							/>
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="mt-4 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
				{m.account_history_empty()}
			</p>
		{/if}
	</section>

	{#if data.canCreateOrganizationApplication}
		<section class="mt-8 grid gap-4 sm:grid-cols-2" aria-label={m.account_actions_label()}>
			<a
				class="rounded-xl border bg-background p-5 shadow-sm transition-shadow hover:shadow-md"
				href={resolve('/account/organizations/new')}
			>
				<h2 class="font-semibold">{m.account_create_organization()}</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					{m.account_create_organization_description()}
				</p>
			</a>
			<a
				class="rounded-xl border bg-background p-5 shadow-sm transition-shadow hover:shadow-md"
				href={resolve('/account/organization-applications')}
			>
				<ClipboardListIcon class="size-5" />
				<h2 class="mt-4 font-semibold">{m.account_applications_title()}</h2>
				<p class="mt-1 text-sm text-muted-foreground">{m.account_applications_description()}</p>
			</a>
		</section>
	{/if}
</div>
