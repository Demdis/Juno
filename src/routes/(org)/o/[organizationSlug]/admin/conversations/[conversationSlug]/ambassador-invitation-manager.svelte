<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Table from '$lib/components/ui/table';
	import * as m from '$lib/paraglide/messages';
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
		toast.success(m.conversation_ambassador_copy_success());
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
			toast.error(m.conversation_ambassador_create_error());
		} finally {
			pending = false;
		}
	};

	const revokeAssignment = async (assignmentId: string) => {
		pending = true;
		try {
			await revokeAmbassadorAssignment({ ...locator, assignmentId });
			await assignments.refresh();
			toast.success(m.conversation_ambassador_revoke_assignment_success());
		} catch {
			toast.error(m.conversation_ambassador_revoke_assignment_error());
		} finally {
			pending = false;
		}
	};

	const revokeLink = async (invitationId: string) => {
		pending = true;
		try {
			await revokeAmbassadorInvitation({ ...locator, invitationId });
			await invitations.refresh();
			toast.success(m.conversation_ambassador_revoke_link_success());
		} catch {
			toast.error(m.conversation_ambassador_revoke_link_error());
		} finally {
			pending = false;
		}
	};
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="max-w-2xl text-sm text-muted-foreground">
			{m.conversation_ambassador_create_help()}
		</p>
		<Button type="button" disabled={pending} onclick={() => void createLink()}>
			{m.conversation_ambassador_create_action()}
		</Button>
	</div>

	{#if issuedUrl}
		<div class="rounded-md border bg-muted/30 p-3">
			<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
				{m.conversation_ambassador_created_label()}
			</p>
			<code class="mt-1 block break-all text-sm">{issuedUrl}</code>
			<Button class="mt-2" size="sm" variant="outline" onclick={() => void copyUrl(issuedUrl!)}>
				{copied
					? m.conversation_admin_link_copied_action()
					: m.conversation_admin_link_copy_action()}
			</Button>
		</div>
	{/if}

	{#if (invitations.current ?? []).length === 0}
		<p class="text-sm text-muted-foreground">{m.conversation_ambassador_links_empty()}</p>
	{:else}
		<div class="overflow-x-auto rounded-md border">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>{m.conversation_ambassador_column_created()}</Table.Head>
						<Table.Head>{m.conversation_ambassador_column_expires()}</Table.Head>
						<Table.Head>{m.conversation_ambassador_column_status()}</Table.Head>
						<Table.Head class="text-right">{m.conversation_ambassador_column_accepted()}</Table.Head
						>
						<Table.Head class="text-right">{m.conversation_ambassador_column_actions()}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each invitations.current ?? [] as invitation (invitation.id)}
						<Table.Row>
							<Table.Cell>{formatDate(invitation.createdAt)}</Table.Cell>
							<Table.Cell>{formatDate(invitation.expiresAt)}</Table.Cell>
							<Table.Cell>
								<Badge variant={invitation.status === 'active' ? 'default' : 'secondary'}>
									{invitation.status === 'active'
										? m.conversation_ambassador_status_active()
										: m.conversation_ambassador_status_revoked()}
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
										{m.conversation_ambassador_revoke_link()}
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
		<h3 class="text-sm font-medium">{m.conversation_ambassador_current_title()}</h3>
		{#if (assignments.current ?? []).length === 0}
			<p class="text-sm text-muted-foreground">{m.conversation_ambassador_current_empty()}</p>
		{:else}
			<div class="overflow-x-auto rounded-md border">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head>{m.conversation_ambassador_column_ambassador()}</Table.Head>
							<Table.Head>{m.conversation_ambassador_column_source()}</Table.Head>
							<Table.Head>{m.conversation_ambassador_column_status()}</Table.Head>
							<Table.Head class="text-right"
								>{m.conversation_ambassador_column_actions()}</Table.Head
							>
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
										{assignment.status === 'active'
											? m.conversation_ambassador_status_active()
											: m.conversation_ambassador_status_revoked()}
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
											{m.conversation_ambassador_revoke_assignment()}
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
