<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const returnPath = $derived(`${page.url.pathname}${page.url.search}`);
	const signInHref = $derived(
		resolve(`/auth/sign-in?redirectTo=${encodeURIComponent(returnPath)}`)
	);
	const signUpHref = $derived(
		resolve(`/auth/sign-up?redirectTo=${encodeURIComponent(returnPath)}`)
	);
	const inspection = $derived(data.inspection);
</script>

<svelte:head>
	<title>Ambassador invitation · Juno</title>
</svelte:head>

<section class="mx-auto max-w-xl px-4 py-16">
	<Card.Root>
		<Card.Header>
			<Card.Title>Ambassador invitation</Card.Title>
			<Card.Description>
				{#if inspection.status === 'active'}
					{inspection.inviterName ?? 'An organizer'} invited you to help share {inspection
						.conversation.title} for {inspection.organization.name}.
				{:else}
					This invitation cannot be used.
				{/if}
			</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-4">
			{#if form?.message}
				<p class="text-sm text-destructive" role="alert">{form.message}</p>
			{/if}

			{#if inspection.status === 'active' && !data.signedIn}
				<p class="text-sm text-muted-foreground">
					Sign in or create an account to accept. You will return to this invitation.
				</p>
				<div class="flex flex-wrap gap-2">
					<Button href={signInHref}>Sign in</Button>
					<Button href={signUpHref} variant="outline">Create account</Button>
				</div>
			{:else if inspection.status === 'active'}
				<div class="flex flex-wrap gap-2">
					<form method="POST" action="?/accept" use:enhance>
						<Button type="submit">Accept</Button>
					</form>
					<form method="POST" action="?/decline" use:enhance>
						<Button type="submit" variant="outline">Decline</Button>
					</form>
				</div>
			{:else}
				<p class="text-sm text-muted-foreground">
					The invitation may have expired, been revoked, or the link may be incorrect.
				</p>
			{/if}
		</Card.Content>
	</Card.Root>
</section>
