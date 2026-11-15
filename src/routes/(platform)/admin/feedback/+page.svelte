<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import ImageIcon from '@lucide/svelte/icons/image';
	import FeedbackStatusBadge from './feedback-status-badge.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const tabs = $derived([
		{ value: 'open', label: m.platform_admin_feedback_status_open() },
		{ value: 'done', label: m.platform_admin_feedback_status_done() },
		{ value: 'rejected', label: m.platform_admin_feedback_status_rejected() },
		{ value: 'all', label: m.platform_admin_feedback_status_all() }
	]);

	const formatDate = (value: Date | string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);
</script>

<svelte:head><title>{m.platform_admin_feedback_page_title()}</title></svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<h1 class="text-3xl font-semibold tracking-tight">{m.platform_admin_feedback()}</h1>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.platform_admin_feedback_description({ count: data.total })}
		</p>
	</header>

	<nav class="mt-6 flex flex-wrap gap-2" aria-label={m.platform_admin_feedback_status_filter()}>
		{#each tabs as tab (tab.value)}
			<Button
				size="sm"
				variant={data.status === tab.value ? 'default' : 'outline'}
				href={`?status=${tab.value}`}
				aria-current={data.status === tab.value ? 'page' : undefined}>{tab.label}</Button
			>
		{/each}
	</nav>

	<div class="mt-4 overflow-hidden rounded-xl border bg-background shadow-sm">
		<div class="overflow-x-auto">
			<table class="w-full min-w-[48rem] text-left text-sm">
				<thead
					class="border-b bg-muted/50 text-xs font-medium tracking-wide text-muted-foreground uppercase"
				>
					<tr>
						<th class="px-5 py-3">{m.platform_admin_feedback_column_from()}</th>
						<th class="px-5 py-3">{m.platform_admin_feedback_column_message()}</th>
						<th class="px-5 py-3">{m.platform_admin_feedback_column_status()}</th>
						<th class="px-5 py-3">{m.platform_admin_feedback_column_sent()}</th>
						<th class="w-10 px-5 py-3"><span class="sr-only">{m.platform_admin_open()}</span></th>
					</tr>
				</thead>
				<tbody class="divide-y">
					{#each data.feedback as item (item.id)}
						{@const href = resolve(`/admin/feedback/${item.id}`)}
						<tr class="group hover:bg-muted/30">
							<td class="px-5 py-4 align-top">
								<p class="font-medium">
									{item.authorName ?? m.platform_admin_feedback_deleted_user()}
								</p>
								{#if item.authorEmail}
									<p class="mt-0.5 text-xs text-muted-foreground">{item.authorEmail}</p>
								{/if}
							</td>
							<td class="px-5 py-4 align-top">
								<a class="line-clamp-2 group-hover:underline" {href}>{item.excerpt}</a>
								<p class="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
									<span class="truncate font-mono">{item.path}</span>
									{#if item.screenshotCount}
										<span class="inline-flex items-center gap-1"
											><ImageIcon class="size-3" />{item.screenshotCount}</span
										>
									{/if}
								</p>
							</td>
							<td class="px-5 py-4 align-top"><FeedbackStatusBadge status={item.status} /></td>
							<td class="px-5 py-4 align-top whitespace-nowrap text-muted-foreground">
								{formatDate(item.createdAt)}
							</td>
							<td class="px-5 py-4 align-top">
								<a aria-label={m.platform_admin_feedback_open()} {href}
									><ChevronRightIcon class="size-4 text-muted-foreground" /></a
								>
							</td>
						</tr>
					{:else}
						<tr>
							<td class="px-5 py-10 text-center text-muted-foreground" colspan="5">
								{data.status === 'all'
									? m.platform_admin_feedback_empty()
									: m.platform_admin_feedback_empty_status()}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>

	{#if data.totalPages > 1}
		<nav
			class="mt-4 flex items-center justify-end gap-2 text-sm"
			aria-label={m.platform_admin_feedback_pagination()}
		>
			{#if data.page > 1}
				<Button variant="outline" size="sm" href={`?status=${data.status}&page=${data.page - 1}`}
					>{m.platform_admin_feedback_previous()}</Button
				>
			{/if}
			<span class="text-muted-foreground"
				>{m.platform_admin_feedback_page_of({ page: data.page, total: data.totalPages })}</span
			>
			{#if data.page < data.totalPages}
				<Button variant="outline" size="sm" href={`?status=${data.status}&page=${data.page + 1}`}
					>{m.platform_admin_feedback_next()}</Button
				>
			{/if}
		</nav>
	{/if}
</div>
