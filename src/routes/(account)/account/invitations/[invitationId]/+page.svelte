<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { organizationInvitationRoleLabel } from '$lib/organization-invitation-presentation';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.organization_invitations_consent_title()}</title>
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<div class="mx-auto max-w-xl space-y-6 px-6 py-12">
	<h1 class="text-2xl font-semibold">{m.organization_invitations_consent_title()}</h1>
	{#if form?.response}
		<p role="status">
			{form.response === 'accepted'
				? m.organization_invitations_accepted()
				: m.organization_invitations_declined()}
		</p>
		{#if form.response === 'accepted'}
			<p>{m.organization_invitations_joined()}</p>
		{/if}
	{:else if data.invitation}
		<p>
			{m.organization_invitations_invited({
				organization: data.invitation.organizationName,
				role: organizationInvitationRoleLabel(data.invitation.role)
			})}
		</p>
		<p>
			{m.organization_invitations_consent_scope()}
		</p>
		<p>
			{m.organization_invitations_expires({
				date: new Date(data.invitation.expiresAt).toLocaleString(getLocale())
			})}
		</p>
		<div class="flex gap-3">
			<form method="POST" action="?/accept">
				<Button type="submit">{m.organization_invitations_accept()}</Button>
			</form>
			<form method="POST" action="?/reject">
				<Button type="submit" variant="outline">{m.organization_invitations_decline()}</Button>
			</form>
		</div>
	{:else}
		<p>
			{m.organization_invitations_unavailable()}
		</p>
	{/if}
	<a class="underline" href={resolve('/account')}>{m.organization_invitations_back()}</a>
</div>
