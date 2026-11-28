<script lang="ts">
	import { resolve } from '$app/paths';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const formatDate = (value: Date | string | null) =>
		value
			? new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
					new Date(value)
				)
			: m.platform_admin_never();
</script>

<svelte:head>
	<title>{m.platform_admin_users_page_title()}</title>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">{m.platform_admin_title()}</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.platform_admin_registered_users()}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.platform_admin_users_description()}
		</p>
	</header>

	<form class="mt-8 max-w-md" method="GET">
		<label class="sr-only" for="user-search">{m.platform_admin_users_search_label()}</label>
		<div class="relative">
			<SearchIcon class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
			<Input
				id="user-search"
				name="q"
				value={data.query}
				placeholder={m.platform_admin_users_search_placeholder()}
				class="pl-9"
			/>
		</div>
	</form>

	<div class="mt-6 overflow-hidden rounded-xl border bg-background shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[48rem] text-left text-sm">
				<thead
					class="border-b bg-muted/50 text-xs font-medium tracking-wide text-muted-foreground uppercase"
				>
					<tr>
						<th class="px-5 py-3">{m.platform_admin_user()}</th>
						<th class="px-5 py-3">{m.platform_admin_organizations()}</th>
						<th class="px-5 py-3">{m.platform_admin_last_sign_in()}</th>
						<th class="w-10 px-5 py-3"><span class="sr-only">{m.platform_admin_open()}</span></th>
					</tr>
				</thead>
				<tbody class="divide-y">
					{#each data.users as user (user.id)}
						<tr class="group hover:bg-muted/30">
							<td class="px-5 py-4">
								<a
									class="font-medium group-hover:underline"
									href={resolve(`/admin/users/${user.id}`)}>{user.name}</a
								>
								<p class="mt-0.5 text-xs text-muted-foreground">{user.email}</p>
							</td>
							<td class="px-5 py-4">
								{#if user.memberships.length}
									<span>{user.memberships[0].organizationName}</span>
									{#if user.memberships.length > 1}
										<span class="ml-1 text-xs text-muted-foreground"
											>{user.memberships.length === 2
												? m.platform_admin_more_one({ count: user.memberships.length - 1 })
												: m.platform_admin_more_many({ count: user.memberships.length - 1 })}</span
										>
									{/if}
								{:else}
									<span class="text-muted-foreground">{m.platform_admin_no_organizations()}</span>
								{/if}
							</td>
							<td class="px-5 py-4 text-muted-foreground">{formatDate(user.lastSignInAt)}</td>
							<td class="px-5 py-4">
								<a
									aria-label={m.platform_admin_open_named({ name: user.name })}
									href={resolve(`/admin/users/${user.id}`)}
									><ChevronRightIcon class="size-4 text-muted-foreground" /></a
								>
							</td>
						</tr>
					{:else}
						<tr
							><td class="px-5 py-10 text-center text-muted-foreground" colspan="4"
								>{m.platform_admin_no_users_match()}</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
