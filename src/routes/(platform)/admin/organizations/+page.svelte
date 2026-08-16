<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>{m.platform_admin_organizations_page_title()}</title></svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">{m.platform_admin_title()}</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">{m.platform_admin_organizations()}</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.platform_admin_organizations_description()}
		</p>
	</header>

	{#if data.createdSlug}<p class="mt-6 rounded-lg border bg-background p-4 text-sm" role="status">
			{m.platform_admin_organization_created({ slug: data.createdSlug })}
		</p>{/if}

	<section
		class="mt-8 max-w-3xl rounded-xl border bg-background p-5 shadow-sm"
		aria-labelledby="create-title"
	>
		<h2 id="create-title" class="text-lg font-semibold">
			{m.platform_admin_create_organization()}
		</h2>
		<p class="mt-1 text-sm text-muted-foreground">
			{m.platform_admin_create_organization_description()}
		</p>
		{#if form?.message}<p
				class="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
				role="alert"
			>
				{form.message}
			</p>{/if}
		<form method="POST" action="?/create" use:enhance class="mt-4 grid gap-4 sm:grid-cols-2">
			<label class="grid gap-1.5 text-sm font-medium">
				{m.platform_admin_organization_name()}
				<Input name="name" required autocomplete="organization" value={form?.name ?? ''} />
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				{m.platform_admin_requested_address()}
				<Input
					name="slug"
					required
					pattern="[a-z0-9-]+"
					placeholder="example-org"
					value={form?.slug ?? ''}
				/>
			</label>
			<label class="grid gap-1.5 text-sm font-medium sm:col-span-2">
				{m.platform_admin_contact_email()}
				<Input
					name="ownerEmail"
					type="email"
					required
					autocomplete="email"
					value={form?.ownerEmail ?? ''}
				/>
				<span class="text-xs font-normal text-muted-foreground"
					>{m.platform_admin_create_organization_owner_hint()}</span
				>
			</label>
			<div class="sm:col-span-2">
				<Button type="submit">{m.platform_admin_create_organization_submit()}</Button>
			</div>
		</form>
	</section>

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
