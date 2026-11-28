<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as m from '$lib/paraglide/messages';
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
	<title>{m.conversation_ambassador_invite_meta_title()}</title>
</svelte:head>

<section class="mx-auto max-w-xl px-4 py-16">
	<Card.Root>
		<Card.Header>
			<Card.Title>{m.conversation_ambassador_invite_title()}</Card.Title>
			<Card.Description>
				{#if inspection.status === 'active'}
					{m.conversation_ambassador_invite_body({
						inviter: inspection.inviterName ?? m.conversation_ambassador_invite_organizer(),
						conversation: inspection.conversation.title,
						organization: inspection.organization.name
					})}
				{:else}
					{m.conversation_ambassador_invite_unavailable_title()}
				{/if}
			</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-4">
			{#if form?.message}
				<p class="text-sm text-destructive" role="alert">{form.message}</p>
			{/if}

			{#if inspection.status === 'active' && !data.signedIn}
				<p class="text-sm text-muted-foreground">
					{m.conversation_ambassador_invite_sign_in_help()}
				</p>
				<div class="flex flex-wrap gap-2">
					<Button href={signInHref}>{m.auth_sign_in_action()}</Button>
					<Button href={signUpHref} variant="outline"
						>{m.conversation_card_create_account_action()}</Button
					>
				</div>
			{:else if inspection.status === 'active'}
				<div class="flex flex-wrap gap-2">
					<form method="POST" action="?/accept" use:enhance>
						<Button type="submit">{m.conversation_ambassador_invite_accept()}</Button>
					</form>
					<form method="POST" action="?/decline" use:enhance>
						<Button type="submit" variant="outline"
							>{m.conversation_ambassador_invite_decline()}</Button
						>
					</form>
				</div>
			{:else}
				<p class="text-sm text-muted-foreground">
					{m.conversation_ambassador_invite_unavailable_help()}
				</p>
			{/if}
		</Card.Content>
	</Card.Root>
</section>
