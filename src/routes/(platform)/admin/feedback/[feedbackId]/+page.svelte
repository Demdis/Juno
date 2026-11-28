<script lang="ts">
	import { resolve } from '$app/paths';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { enhance } from '$app/forms';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import FeedbackStatusBadge from '../feedback-status-badge.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let saving = $state(false);
	let commenting = $state(false);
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

	<header class="mt-6">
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
	</header>

	<section class="mt-6 rounded-xl border bg-background p-5 shadow-sm">
		<p class="text-base whitespace-pre-wrap">{feedback.body}</p>
	</section>

	<form
		method="POST"
		action="?/setStatus"
		class="mt-4 flex flex-wrap items-center gap-3 rounded-xl border bg-background p-4 text-sm"
		use:enhance={() => {
			saving = true;
			return async ({ update }) => {
				await update({ reset: false });
				saving = false;
			};
		}}
	>
		<FeedbackStatusBadge status={feedback.status} />
		{#if feedback.statusUpdatedAt}
			<span class="text-muted-foreground">
				{m.platform_admin_feedback_status_updated({
					name: feedback.statusUpdatedByName ?? m.platform_admin_feedback_deleted_user(),
					date: formatDate(feedback.statusUpdatedAt)
				})}
			</span>
		{/if}
		<div class="ml-auto flex gap-2">
			{#if feedback.status === 'open'}
				<Button type="submit" name="status" value="done" size="sm" disabled={saving}
					>{m.platform_admin_feedback_mark_done()}</Button
				>
				<Button
					type="submit"
					name="status"
					value="rejected"
					size="sm"
					variant="outline"
					disabled={saving}>{m.platform_admin_feedback_reject()}</Button
				>
			{:else}
				<Button
					type="submit"
					name="status"
					value="open"
					size="sm"
					variant="outline"
					disabled={saving}>{m.platform_admin_feedback_reopen()}</Button
				>
			{/if}
		</div>
		{#if form?.message}
			<p class="w-full text-destructive" role="alert">{form.message}</p>
		{/if}
	</form>

	<section class="mt-6" aria-labelledby="feedback-comments-title">
		<h2 id="feedback-comments-title" class="text-sm font-medium">
			{m.platform_admin_feedback_comments()}
		</h2>
		<p class="mt-1 text-xs text-muted-foreground">{m.platform_admin_feedback_comments_hint()}</p>
		<ul class="mt-3 flex flex-col gap-3">
			{#each data.comments as comment (comment.id)}
				<li class="rounded-xl border bg-background p-4 text-sm">
					<div class="flex items-start justify-between gap-3">
						<p class="text-xs text-muted-foreground">
							<span class="font-medium text-foreground"
								>{comment.authorName ?? m.platform_admin_feedback_deleted_user()}</span
							>
							· {formatDate(comment.createdAt)}
						</p>
						<form
							method="POST"
							action="?/deleteComment"
							use:enhance={({ cancel }) => {
								if (!confirm(m.platform_admin_feedback_comment_delete_confirm())) cancel();
							}}
						>
							<input type="hidden" name="commentId" value={comment.id} />
							<Button
								type="submit"
								size="icon-sm"
								variant="ghost"
								aria-label={m.platform_admin_feedback_comment_delete()}><Trash2Icon /></Button
							>
						</form>
					</div>
					<p class="mt-2 whitespace-pre-wrap">{comment.body}</p>
				</li>
			{:else}
				<li class="text-sm text-muted-foreground">{m.platform_admin_feedback_comments_empty()}</li>
			{/each}
		</ul>
		<form
			method="POST"
			action="?/addComment"
			class="mt-3 flex flex-col gap-2"
			use:enhance={() => {
				commenting = true;
				return async ({ update }) => {
					await update();
					commenting = false;
				};
			}}
		>
			<Textarea
				name="body"
				rows={3}
				maxlength={4000}
				required
				aria-label={m.platform_admin_feedback_comment_label()}
				placeholder={m.platform_admin_feedback_comment_placeholder()}
			/>
			{#if form?.commentError}
				<p class="text-sm text-destructive" role="alert">{form.commentError}</p>
			{/if}
			<Button type="submit" size="sm" class="self-end" disabled={commenting}
				>{m.platform_admin_feedback_comment_add()}</Button
			>
		</form>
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
