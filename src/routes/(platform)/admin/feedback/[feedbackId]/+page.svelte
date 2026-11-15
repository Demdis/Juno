<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import CheckIcon from '@lucide/svelte/icons/check';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const feedback = $derived(data.feedback);
	const context = $derived(feedback.context);

	const formatDate = (value: Date | string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'full', timeStyle: 'medium' }).format(
			new Date(value)
		);
</script>

<svelte:head
	><title
		>{m.platform_admin_feedback_detail_title({
			name: feedback.authorName ?? m.platform_admin_feedback_deleted_user()
		})}</title
	></svelte:head
>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<a
		class="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
		href={resolve('/admin/feedback')}
		><ArrowLeftIcon class="size-4" />{m.platform_admin_feedback_all()}</a
	>

	<header class="mt-6 flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold tracking-tight">
				{#if feedback.userId}
					<a class="hover:underline" href={resolve(`/admin/users/${feedback.userId}`)}
						>{feedback.authorName}</a
					>
				{:else}
					{m.platform_admin_feedback_deleted_user()}
				{/if}
			</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				{[feedback.authorEmail, formatDate(feedback.createdAt)].filter(Boolean).join(' · ')}
			</p>
		</div>
		<form method="POST" action="?/setResolved" use:enhance class="flex items-center gap-3">
			{#if feedback.resolvedAt}
				<Badge variant="secondary"
					><CheckIcon class="size-3" />{m.platform_admin_feedback_done_at({
						date: formatDate(feedback.resolvedAt)
					})}</Badge
				>
				<input type="hidden" name="resolved" value="false" />
				<Button type="submit" variant="outline">{m.platform_admin_feedback_reopen()}</Button>
			{:else}
				<input type="hidden" name="resolved" value="true" />
				<Button type="submit"
					><CheckIcon class="size-4" />{m.platform_admin_feedback_mark_done()}</Button
				>
			{/if}
		</form>
	</header>

	<section class="mt-6 rounded-xl border bg-background p-5 shadow-sm">
		<p class="text-base whitespace-pre-wrap">{feedback.body}</p>
	</section>

	<dl class="mt-6 grid gap-x-6 gap-y-3 rounded-xl border bg-background p-5 text-sm sm:grid-cols-2">
		<div>
			<dt class="text-xs text-muted-foreground">{m.platform_admin_feedback_field_page()}</dt>
			<dd class="mt-0.5 font-mono break-all">{feedback.path}</dd>
		</div>
		{#if context}
			<div>
				<dt class="text-xs text-muted-foreground">{m.platform_admin_feedback_field_target()}</dt>
				<dd class="mt-0.5 break-all">
					{#if context.target}
						{context.target.label || m.platform_admin_feedback_target_no_text()}
						<span class="block font-mono text-xs text-muted-foreground"
							>{context.target.selector}</span
						>
					{:else}
						{m.platform_admin_feedback_whole_page()}
					{/if}
				</dd>
			</div>
			<div>
				<dt class="text-xs text-muted-foreground">{m.platform_admin_feedback_field_viewport()}</dt>
				<dd class="mt-0.5">
					{m.platform_admin_feedback_viewport_value({
						width: context.viewport.width,
						height: context.viewport.height,
						dpr: context.viewport.dpr,
						scroll: Math.round(context.scroll.y)
					})}
				</dd>
			</div>
			<div>
				<dt class="text-xs text-muted-foreground">{m.platform_admin_feedback_field_locale()}</dt>
				<dd class="mt-0.5">{context.locale}</dd>
			</div>
			<div class="sm:col-span-2">
				<dt class="text-xs text-muted-foreground">{m.platform_admin_feedback_field_browser()}</dt>
				<dd class="mt-0.5 font-mono text-xs break-all">{context.userAgent}</dd>
			</div>
		{/if}
	</dl>

	{#if feedback.screenshotUrls.length}
		<section class="mt-6">
			<h2 class="text-sm font-medium">{m.platform_admin_feedback_screenshots()}</h2>
			{#each feedback.screenshotUrls as url (url)}
				<img
					src={url}
					alt={m.platform_admin_feedback_screenshot_alt()}
					class="mt-3 w-full rounded-xl border shadow-sm"
				/>
			{/each}
		</section>
	{/if}
</div>
