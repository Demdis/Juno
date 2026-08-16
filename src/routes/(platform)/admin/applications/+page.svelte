<script lang="ts">
	import { resolve } from '$app/paths';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const formatDate = (value: Date | string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(new Date(value));
</script>

<svelte:head><title>{m.platform_admin_requests_page_title()}</title></svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">{m.platform_admin_title()}</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">
			{m.platform_admin_organization_requests()}
		</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.platform_admin_requests_description()}
		</p>
	</header>

	<form class="mt-8 flex max-w-2xl gap-3" method="GET">
		<label class="sr-only" for="request-search">{m.platform_admin_requests_search_label()}</label>
		<div class="relative min-w-0 flex-1">
			<SearchIcon
				class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
			/><Input
				id="request-search"
				name="q"
				value={data.query}
				placeholder={m.platform_admin_requests_search_placeholder()}
				class="pl-9"
			/>
		</div>
		<select
			aria-label={m.platform_admin_request_status()}
			name="status"
			class="h-9 rounded-md border bg-background px-3 text-sm"
			onchange={(event) => event.currentTarget.form?.submit()}
			><option value="pending" selected={data.status === 'pending'}
				>{m.platform_admin_status_pending()}</option
			><option value="all" selected={data.status === 'all'}>{m.platform_admin_status_all()}</option
			><option value="approved" selected={data.status === 'approved'}
				>{m.platform_admin_status_approved()}</option
			><option value="rejected" selected={data.status === 'rejected'}
				>{m.platform_admin_status_rejected()}</option
			><option value="failed" selected={data.status === 'failed'}
				>{m.platform_admin_status_failed()}</option
			></select
		>
	</form>

	<div class="mt-6 overflow-hidden rounded-xl border bg-background shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[52rem] text-left text-sm">
				<thead
					class="border-b bg-muted/50 text-xs font-medium tracking-wide text-muted-foreground uppercase"
					><tr
						><th class="px-5 py-3">{m.platform_admin_organization()}</th><th class="px-5 py-3"
							>{m.platform_admin_requester()}</th
						><th class="px-5 py-3">{m.platform_admin_received()}</th><th class="px-5 py-3"
							>{m.platform_admin_status()}</th
						><th class="w-10 px-5 py-3"><span class="sr-only">{m.platform_admin_open()}</span></th
						></tr
					></thead
				>
				<tbody class="divide-y"
					>{#each data.applications as application (application.id)}<tr
							class="group hover:bg-muted/30"
							><td class="px-5 py-4"
								><a
									class="font-medium group-hover:underline"
									href={resolve(`/admin/applications/${application.id}`)}>{application.name}</a
								>
								<p class="mt-0.5 text-xs text-muted-foreground">/o/{application.slug}</p></td
							><td class="px-5 py-4"
								>{application.applicantName}
								<p class="mt-0.5 text-xs text-muted-foreground">{application.applicantEmail}</p></td
							><td class="px-5 py-4 text-muted-foreground">{formatDate(application.createdAt)}</td
							><td class="px-5 py-4"
								><span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
									>{application.status === 'pending'
										? m.platform_admin_status_pending()
										: application.status === 'approved'
											? m.platform_admin_status_approved()
											: application.status === 'rejected'
												? m.platform_admin_status_rejected()
												: m.platform_admin_status_failed()}</span
								></td
							><td class="px-5 py-4"
								><a
									aria-label={m.platform_admin_review_named({ name: application.name })}
									href={resolve(`/admin/applications/${application.id}`)}
									><ChevronRightIcon class="size-4 text-muted-foreground" /></a
								></td
							></tr
						>{:else}<tr
							><td colspan="5" class="px-5 py-10 text-center text-muted-foreground"
								>{m.platform_admin_no_requests_match()}</td
							></tr
						>{/each}</tbody
				>
			</table>
		</div>
	</div>
</div>
