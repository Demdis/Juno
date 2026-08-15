<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Organization applications · Platform administration · Juno</title>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Platform administration</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Organization applications</h1>
		<p class="mt-2 text-sm text-muted-foreground">
			Review user requests before provisioning an organization.
		</p>
	</header>

	{#if form?.message}
		<p class="mt-6 text-sm text-destructive" role="alert">{form.message}</p>
	{/if}

	<section class="mt-8 grid gap-4" aria-label="Organization applications">
		{#each data.applications as application (application.id)}
			<article class="rounded-xl border bg-background p-5 shadow-sm">
				<div class="flex flex-wrap items-start justify-between gap-4">
					<div class="min-w-0">
						<h2 class="text-lg font-semibold">{application.name}</h2>
						<p class="mt-1 font-mono text-xs text-muted-foreground">/o/{application.slug}</p>
					</div>
					<span class="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize"
						>{application.status}</span
					>
				</div>

				<div class="mt-4 grid gap-4 text-sm sm:grid-cols-2">
					<div>
						<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
							Applicant and owner
						</p>
						<p class="mt-1 font-medium">{application.applicantName}</p>
						<p class="text-muted-foreground">{application.applicantEmail}</p>
					</div>
					<div>
						<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
							Application
						</p>
						<p class="mt-1 text-muted-foreground">
							{application.message || 'No additional information provided.'}
						</p>
					</div>
				</div>

				{#if application.status === 'pending' || application.status === 'failed'}
					<form method="POST" use:enhance class="mt-5 border-t pt-5">
						<input type="hidden" name="requestId" value={application.id} />
						<label class="grid max-w-xl gap-1.5 text-sm font-medium">
							Decision note <span class="font-normal text-muted-foreground">(optional)</span>
							<Textarea name="decisionNote" rows={2} />
						</label>
						<div class="mt-3 flex flex-wrap gap-2">
							<Button type="submit" formaction="?/approve">Approve and create</Button>
							{#if application.status === 'pending'}
								<Button type="submit" variant="outline" formaction="?/reject">Reject</Button>
							{/if}
						</div>
					</form>
				{:else if application.decisionNote}
					<p class="mt-5 border-t pt-4 text-sm text-muted-foreground">{application.decisionNote}</p>
				{/if}
			</article>
		{:else}
			<p class="rounded-xl border bg-background p-6 text-sm text-muted-foreground">
				No applications have been submitted.
			</p>
		{/each}
	</section>
</div>
