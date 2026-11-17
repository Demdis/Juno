<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Alert from '$lib/components/ui/alert';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import Clock3Icon from '@lucide/svelte/icons/clock-3';
	import * as m from '$lib/paraglide/messages';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const blockingApplication = $derived(
		data.applications.find((application) => application.status !== 'approved')
	);

	const statusLabels: Record<string, () => string> = {
		pending: m.account_org_application_status_pending,
		provisioning: m.account_org_application_status_provisioning,
		approved: m.account_org_application_status_approved,
		rejected: m.account_org_application_status_rejected,
		failed: m.account_org_application_status_failed
	};
	const errorMessages = {
		missing_id: m.account_org_application_error_missing_id,
		delete_forbidden: m.account_org_application_error_delete_forbidden,
		delete_not_pending: m.account_org_application_error_delete_not_pending,
		delete_failed: m.account_org_application_error_delete
	};

	const initials = (name: string) =>
		name
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part[0])
			.join('')
			.toUpperCase();
</script>

<svelte:head>
	<title>{m.account_org_application_meta_title_list()}</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-sm font-medium text-muted-foreground">{m.account_org_application_eyebrow()}</p>
			<h1 class="mt-1 text-3xl font-semibold tracking-tight">
				{m.account_org_application_list_title()}
			</h1>
			<p class="mt-2 text-sm text-muted-foreground">
				{m.account_org_application_list_description()}
			</p>
		</div>
		{#if data.canCreateOrganizationApplication}
			{#if blockingApplication}
				<Button variant="outline" disabled>{m.account_org_application_new_organization()}</Button>
			{:else}
				<Button variant="outline" href={resolve('/account/organizations/new')}
					>{m.account_org_application_new_organization()}</Button
				>
			{/if}
		{/if}
	</header>

	{#if blockingApplication && data.canCreateOrganizationApplication}
		<Alert.Root class="mt-6">
			<CircleAlertIcon />
			<Alert.Title>{m.account_org_application_blocking_title()}</Alert.Title>
			<Alert.Description>
				{m.account_org_application_blocking_description()}
			</Alert.Description>
		</Alert.Root>
	{/if}

	{#if form?.errorCode}
		<p class="mt-6 text-sm text-destructive" role="alert">{errorMessages[form.errorCode]()}</p>
	{/if}

	<section class="mt-8 grid gap-4" aria-label={m.account_org_application_list_label()}>
		{#each data.applications as application (application.id)}
			<article class="rounded-xl border bg-background p-5 shadow-sm">
				<div class="flex items-start justify-between gap-4">
					<div class="flex min-w-0 items-center gap-3">
						{#if application.logo}
							<Avatar.Root class="size-11 shrink-0 rounded-lg border bg-muted">
								<Avatar.Image src={application.logo} alt="" class="rounded-lg object-cover" />
								<Avatar.Fallback class="rounded-lg font-medium"
									>{initials(application.name)}</Avatar.Fallback
								>
							</Avatar.Root>
						{/if}
						<h2 class="truncate text-lg font-semibold">{application.name}</h2>
					</div>
					<span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
						>{statusLabels[application.status]?.() ?? application.status}</span
					>
				</div>
				{#if application.decisionNote}
					<p class="mt-4 border-t pt-4 text-sm text-muted-foreground">{application.decisionNote}</p>
				{/if}
				{#if ['pending', 'rejected', 'failed'].includes(application.status)}
					<form method="POST" action="?/delete" class="mt-4 border-t pt-4">
						<input type="hidden" name="requestId" value={application.id} />
						<Button type="submit" variant="destructive" size="sm">
							<Trash2Icon />
							{m.account_org_application_delete()}
						</Button>
					</form>
				{/if}
			</article>
		{:else}
			<div class="rounded-xl border bg-background p-8 text-center shadow-sm">
				<Clock3Icon class="mx-auto size-6 text-muted-foreground" />
				<h2 class="mt-3 font-semibold">{m.account_org_application_empty_title()}</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					{m.account_org_application_empty_description()}
				</p>
				{#if data.canCreateOrganizationApplication}
					<Button class="mt-5" href={resolve('/account/organizations/new')}
						>{m.account_org_application_new_organization()}</Button
					>
				{/if}
			</div>
		{/each}
	</section>
</div>
