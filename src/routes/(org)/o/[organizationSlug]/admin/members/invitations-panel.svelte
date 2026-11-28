<script module lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { resolve } from '$app/paths';

	export function invitationLink(invitationId: string) {
		return resolve('/(account)/account/invitations/[invitationId]', {
			invitationId: encodeURIComponent(invitationId)
		});
	}

	import type { InvitationResendOutcome } from '$lib/server/repositories/organization-invitations';

	export function resendMessage(result: InvitationResendOutcome) {
		return result.outcome === 'replaced'
			? m.organization_invitations_replaced()
			: m.organization_invitations_renewed();
	}
</script>

<script lang="ts">
	import {
		organizationInvitationRoleLabel,
		organizationInvitationStatusLabel
	} from '$lib/organization-invitation-presentation';
	import { getLocale } from '$lib/paraglide/runtime';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import {
		createOrganizationInvitation,
		cancelOrganizationInvitation,
		resendOrganizationInvitation
	} from './invitations.remote';

	let {
		organizationSlug,
		invitations
	}: {
		organizationSlug: string;
		invitations: Array<{
			id: string;
			email: string;
			role: string;
			status: string;
			expiresAt: Date;
		}>;
	} = $props();
	let email = $state('');
	let role = $state<'participant' | 'viewer' | 'moderator' | 'admin'>('participant');
	let busy = $state(false);
	let message = $state('');
	let refreshedInvitations = $state<typeof invitations | null>(null);
	let resendResult = $state<InvitationResendOutcome | null>(null);
	let visibleInvitations = $derived(refreshedInvitations ?? invitations);
	async function run(
		operation: () => Promise<
			typeof invitations | Awaited<ReturnType<typeof resendOrganizationInvitation>>
		>
	) {
		busy = true;
		message = '';
		resendResult = null;
		try {
			const result = await operation();
			if (Array.isArray(result)) {
				refreshedInvitations = result;
				message = m.organization_invitations_updated();
			} else {
				refreshedInvitations = result.invitations;
				resendResult = result;
				message = resendMessage(result);
			}
		} catch {
			message = m.organization_invitations_update_error();
		} finally {
			busy = false;
		}
	}
	async function copyLink(invitationId: string) {
		try {
			await navigator.clipboard.writeText(
				new URL(invitationLink(invitationId), window.location.origin).href
			);
			message = m.organization_invitations_copied();
		} catch {
			message = m.organization_invitations_copy_error();
		}
	}
</script>

<section class="mt-8 space-y-4 rounded-xl border p-5" aria-labelledby="invitations-title">
	<h2 id="invitations-title" class="text-xl font-semibold">{m.organization_invitations_title()}</h2>
	<p class="text-sm text-muted-foreground">
		{m.organization_invitations_scope()}
	</p>
	<p class="text-sm text-muted-foreground">
		{m.organization_invitations_expiry_help()}
	</p>
	<form
		class="flex flex-wrap items-end gap-3"
		onsubmit={(event) => {
			event.preventDefault();
			void run(() => createOrganizationInvitation({ organizationSlug, email, role }));
		}}
	>
		<label class="space-y-1"
			>{m.organization_invitations_email()}<Input
				type="email"
				required
				maxlength={320}
				autocomplete="email"
				bind:value={email}
			/></label
		>
		<label class="space-y-1"
			>{m.organization_invitations_role()}
			<select bind:value={role} class="block h-9 rounded-md border bg-background px-3">
				<option value="participant">{m.organization_invitations_role_participant()}</option>
				<option value="viewer">{m.organization_invitations_role_viewer()}</option>
				<option value="moderator">{m.organization_invitations_role_moderator()}</option>
				<option value="admin">{m.organization_invitations_role_admin()}</option>
			</select>
		</label>
		<Button type="submit" disabled={busy}>{m.organization_invitations_create()}</Button>
	</form>
	{#if message}<p role="status">{message}</p>{/if}
	{#if resendResult}
		<div class="space-y-2 rounded-md border p-3">
			<p>
				{resendResult.outcome === 'replaced'
					? m.organization_invitations_new_link()
					: m.organization_invitations_renewed_link()}
			</p>
			<a class="block break-all text-sm underline" href={invitationLink(resendResult.invitationId)}
				>{invitationLink(resendResult.invitationId)}</a
			>
			<Button variant="outline" disabled={busy} onclick={() => copyLink(resendResult!.invitationId)}
				>{resendResult.outcome === 'replaced'
					? m.organization_invitations_copy_new()
					: m.organization_invitations_copy_renewed()}</Button
			>
		</div>
	{/if}
	<ul class="divide-y">
		{#each visibleInvitations as invitation (invitation.id)}
			<li class="space-y-2 py-4">
				<p>
					<strong>{invitation.email}</strong> — {organizationInvitationRoleLabel(invitation.role)} — {organizationInvitationStatusLabel(
						invitation.status === 'pending' &&
							new Date(invitation.expiresAt).getTime() <= Date.now()
							? 'expired'
							: invitation.status
					)}
				</p>
				<p class="text-sm">
					{m.organization_invitations_expires({
						date: new Date(invitation.expiresAt).toLocaleString(getLocale())
					})}
				</p>
				{#if invitation.status === 'pending'}
					<div class="flex flex-wrap gap-2">
						<Button variant="outline" disabled={busy} onclick={() => copyLink(invitation.id)}
							>{m.organization_invitations_copy()}</Button
						>
						<Button
							variant="outline"
							disabled={busy}
							onclick={() =>
								run(() =>
									resendOrganizationInvitation({ organizationSlug, invitationId: invitation.id })
								)}>{m.organization_invitations_resend()}</Button
						>
						<Button
							variant="outline"
							disabled={busy}
							onclick={() =>
								run(() =>
									cancelOrganizationInvitation({ organizationSlug, invitationId: invitation.id })
								)}>{m.organization_invitations_revoke()}</Button
						>
					</div>
					<a class="block break-all text-sm underline" href={invitationLink(invitation.id)}
						>{m.organization_invitations_open()}</a
					>
				{/if}
			</li>
		{:else}<li class="py-4 text-sm text-muted-foreground">
				{m.organization_invitations_empty()}
			</li>{/each}
	</ul>
</section>
