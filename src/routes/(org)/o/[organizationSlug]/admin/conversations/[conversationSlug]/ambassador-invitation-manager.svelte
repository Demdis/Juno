<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Table from '$lib/components/ui/table';
	import { getLocale } from '$lib/paraglide/runtime';
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import {
		createAmbassadorInvitation,
		listAmbassadorAssignments,
		listAmbassadorInvitations,
		revokeAmbassadorAssignment,
		revokeAmbassadorInvitation
	} from './ambassadors.remote';

	let {
		organizationSlug,
		conversationSlug
	}: {
		organizationSlug: string;
		conversationSlug: string;
	} = $props();

	const locator = untrack(() => ({ organizationSlug, conversationSlug }));
	const invitations = listAmbassadorInvitations(locator);
	const assignments = listAmbassadorAssignments(locator);
	let pending = $state(false);
	let issuedUrl = $state<string | null>(null);
	let copied = $state(false);

	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);

	const copyUrl = async (url: string) => {
		await navigator.clipboard.writeText(new URL(url, window.location.origin).href);
		copied = true;
		toast.success('Invitation link copied.');
	};

	const createLink = async () => {
		pending = true;
		copied = false;
		try {
			const created = await createAmbassadorInvitation(locator);
			if (!created) throw new Error('Invitation was not created');
			issuedUrl = created.url;
			await invitations.refresh();
			await copyUrl(created.url);
		} catch {
			toast.error('The invitation link could not be created.');
		} finally {
			pending = false;
		}
	};

	const revokeAssignment = async (assignmentId: string) => {
		pending = true;
		try {
			await revokeAmbassadorAssignment({ ...locator, assignmentId });
			await assignments.refresh();
			toast.success('Ambassador assignment revoked.');
		} catch {
			toast.error('The ambassador assignment could not be revoked.');
		} finally {
			pending = false;
		}
	};

	const revokeLink = async (invitationId: string) => {
		pending = true;
		try {
			await revokeAmbassadorInvitation({ ...locator, invitationId });
			await invitations.refresh();
			toast.success('Invitation link revoked.');
		} catch {
			toast.error('The invitation link could not be revoked.');
		} finally {
			pending = false;
		}
	};
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="max-w-2xl text-sm text-muted-foreground">
			Create a seven-day link that multiple people can accept. The full URL is shown only when you
			create or copy it.
		</p>
		<Button type="button" disabled={pending} onclick={() => void createLink()}>
			Create invitation link
		</Button>
	</div>

	{#if issuedUrl}
		<div class="rounded-md border bg-muted/30 p-3">
			<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
				New invitation link
			</p>
			<code class="mt-1 block break-all text-sm">{issuedUrl}</code>
			<Button class="mt-2" size="sm" variant="outline" onclick={() => void copyUrl(issuedUrl!)}>
				{copied ? 'Copied' : 'Copy link'}
			</Button>
		</div>
	{/if}

	{#if (invitations.current ?? []).length === 0}
		<p class="text-sm text-muted-foreground">No ambassador invitation links yet.</p>
	{:else}
		<div class="overflow-x-auto rounded-md border">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Created</Table.Head>
						<Table.Head>Expires</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head class="text-right">Accepted</Table.Head>
						<Table.Head class="text-right">Actions</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each invitations.current ?? [] as invitation (invitation.id)}
						<Table.Row>
							<Table.Cell>{formatDate(invitation.createdAt)}</Table.Cell>
							<Table.Cell>{formatDate(invitation.expiresAt)}</Table.Cell>
							<Table.Cell>
								<Badge variant={invitation.status === 'active' ? 'default' : 'secondary'}>
									{invitation.status === 'active' ? 'Active' : 'Revoked'}
								</Badge>
							</Table.Cell>
							<Table.Cell class="text-right tabular-nums">{invitation.acceptanceCount}</Table.Cell>
							<Table.Cell class="text-right">
								{#if invitation.status === 'active'}
									<Button
										size="sm"
										variant="outline"
										disabled={pending}
										onclick={() => void revokeLink(invitation.id)}
									>
										Revoke
									</Button>
								{/if}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	{/if}

	<div class="space-y-2">
		<h3 class="text-sm font-medium">Current ambassadors</h3>
		{#if (assignments.current ?? []).length === 0}
			<p class="text-sm text-muted-foreground">No one has accepted an invitation yet.</p>
		{:else}
			<div class="overflow-x-auto rounded-md border">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>Ambassador</Table.Head>
							<Table.Head>Source</Table.Head>
							<Table.Head>Status</Table.Head>
							<Table.Head class="text-right">Actions</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each assignments.current ?? [] as assignment (assignment.id)}
							<Table.Row>
								<Table.Cell class="font-medium">{assignment.memberName}</Table.Cell>
								<Table.Cell>
									<p>{assignment.sourceName}</p>
									<code class="text-xs text-muted-foreground">{assignment.sourceSlug}</code>
								</Table.Cell>
								<Table.Cell>
									<Badge variant={assignment.status === 'active' ? 'default' : 'secondary'}>
										{assignment.status === 'active' ? 'Active' : 'Revoked'}
									</Badge>
								</Table.Cell>
								<Table.Cell class="text-right">
									{#if assignment.status === 'active'}
										<Button
											size="sm"
											variant="outline"
											disabled={pending}
											onclick={() => void revokeAssignment(assignment.id)}
										>
											Revoke access
										</Button>
									{/if}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		{/if}
	</div>
</div>
