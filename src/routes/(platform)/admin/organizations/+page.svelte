<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{m.platform_admin_organizations_page_title()}</title></svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">{m.platform_admin_title()}</p>
			<h1 class="mt-1 text-3xl font-semibold tracking-tight">
				{m.platform_admin_organizations()}
			</h1>
			<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
				{m.platform_admin_organizations_description()}
			</p>
		</div>
		<Button href="/admin/organizations/new">{m.platform_admin_create_organization()}</Button>
	</header>

	{#if data.createdSlug}<p class="mt-6 rounded-lg border bg-background p-4 text-sm" role="status">
			{m.platform_admin_organization_created({ slug: data.createdSlug })}
		</p>{/if}

	<form class="mt-8 max-w-md" method="GET">
		<label class="sr-only" for="organization-search"
			>{m.platform_admin_organizations_search_label()}</label
		>
		<div class="relative">
			<SearchIcon class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
			<Input
				id="organization-search"
				name="q"
				value={data.query}
				placeholder={m.platform_admin_organizations_search_placeholder()}
				class="pl-9"
			/>
		</div>
	</form>

	<div class="mt-6 overflow-hidden rounded-xl border bg-background shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[44rem] text-left text-sm">
				<thead
					class="border-b bg-muted/50 text-xs font-medium tracking-wide text-muted-foreground uppercase"
				>
					<tr
						><th class="px-5 py-3">{m.platform_admin_organization()}</th><th class="px-5 py-3"
							>{m.platform_admin_members()}</th
						><th class="px-5 py-3">{m.platform_admin_conversations()}</th><th class="w-10 px-5 py-3"
							><span class="sr-only">{m.platform_admin_open()}</span></th
						></tr
					>
				</thead>
				<tbody class="divide-y">
					{#each data.organizations as organization (organization.id)}
						<tr class="group hover:bg-muted/30">
							<td class="px-5 py-4"
								><a
									class="font-medium group-hover:underline"
									href={resolve(`/admin/organizations/${organization.slug}`)}>{organization.name}</a
								>
								<p class="mt-0.5 text-xs text-muted-foreground">/o/{organization.slug}</p></td
							>
							<td class="px-5 py-4 tabular-nums">{organization.memberCount}</td>
							<td class="px-5 py-4 tabular-nums">{organization.conversationCount}</td>
							<td class="px-5 py-4"
								><a
									aria-label={m.platform_admin_open_named({ name: organization.name })}
									href={resolve(`/admin/organizations/${organization.slug}`)}
									><ChevronRightIcon class="size-4 text-muted-foreground" /></a
								></td
							>
						</tr>
					{:else}<tr
							><td class="px-5 py-10 text-center text-muted-foreground" colspan="4"
								>{m.platform_admin_no_organizations_match()}</td
							></tr
						>{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
