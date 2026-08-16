<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import { Textarea } from '$lib/components/ui/textarea';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const canDecide = $derived(['pending', 'failed'].includes(data.application.status));
</script>

<svelte:head
	><title>{data.application.name} · {m.platform_admin_organization_requests()} · Juno</title
	></svelte:head
>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<a
		class="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
		href={resolve('/admin/applications')}
		><ArrowLeftIcon class="size-4" />{m.platform_admin_organization_requests()}</a
	>
	<header class="mt-6 flex flex-wrap items-start justify-between gap-4">
		<div>
			<h1 class="text-3xl font-semibold tracking-tight">{data.application.name}</h1>
			<p class="mt-2 text-sm text-muted-foreground">/o/{data.application.slug}</p>
		</div>
		<span class="rounded-full bg-muted px-3 py-1 text-xs font-medium"
			>{data.application.status === 'pending'
				? m.platform_admin_status_pending()
				: data.application.status === 'approved'
					? m.platform_admin_status_approved()
					: data.application.status === 'rejected'
						? m.platform_admin_status_rejected()
						: m.platform_admin_status_failed()}</span
		>
	</header>

	{#if form?.message}<p
			class="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
			role="alert"
		>
			{form.message}
		</p>{/if}

	<div class="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
		<section class="rounded-xl border bg-background p-6 shadow-sm" aria-labelledby="request-title">
			<h2 id="request-title" class="text-lg font-semibold">
				{m.platform_admin_request_information()}
			</h2>
			<dl class="mt-6 grid gap-6 text-sm sm:grid-cols-2">
				<div>
					<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						{m.platform_admin_organization_name()}
					</dt>
					<dd class="mt-1.5 font-medium">{data.application.name}</dd>
				</div>
				<div>
					<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						{m.platform_admin_requested_address()}
					</dt>
					<dd class="mt-1.5">/o/{data.application.slug}</dd>
				</div>
				<div>
					<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						{m.platform_admin_requester()}
					</dt>
					<dd class="mt-1.5 font-medium">{data.application.applicantName}</dd>
					<dd class="text-muted-foreground">{data.application.applicantEmail}</dd>
				</div>
				<div>
					<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						{m.platform_admin_contact_email()}
					</dt>
					<dd class="mt-1.5">{data.application.contactEmail}</dd>
				</div>
				<div class="sm:col-span-2">
					<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						{m.platform_admin_purpose()}
					</dt>
					<dd class="mt-1.5 leading-6 text-muted-foreground">
						{data.application.message || m.platform_admin_no_purpose()}
					</dd>
				</div>
			</dl>
		</section>

		<aside class="rounded-xl border bg-background p-6 shadow-sm">
			<h2 class="text-lg font-semibold">{m.platform_admin_decision()}</h2>
			{#if canDecide}
				<p class="mt-2 text-sm leading-6 text-muted-foreground">
					{m.platform_admin_decision_description()}
				</p>
				<form method="POST" use:enhance class="mt-5">
					<label class="grid gap-1.5 text-sm font-medium"
						>{m.platform_admin_decision_note()}
						<span class="font-normal text-muted-foreground">{m.platform_admin_optional()}</span
						><Textarea name="decisionNote" rows={4} /></label
					>
					<div class="mt-4 grid gap-2">
						<Button type="submit" formaction="?/approve">{m.platform_admin_approve_create()}</Button
						>{#if data.application.status === 'pending'}<Button
								type="submit"
								variant="outline"
								formaction="?/reject">{m.platform_admin_decline_request()}</Button
							>{/if}
					</div>
				</form>
			{:else}
				<p class="mt-2 text-sm text-muted-foreground">{m.platform_admin_request_reviewed()}</p>
				{#if data.application.decisionNote}<p class="mt-4 rounded-lg bg-muted p-3 text-sm">
						{data.application.decisionNote}
					</p>{/if}
			{/if}
		</aside>
	</div>
</div>
