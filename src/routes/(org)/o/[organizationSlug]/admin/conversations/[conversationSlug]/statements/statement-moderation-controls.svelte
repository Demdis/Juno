<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import * as m from '$lib/paraglide/messages';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';
	import { moderateStatement } from './moderation.remote';

	let {
		organizationSlug,
		conversationSlug,
		statementId,
		number,
		status,
		canModerate
	}: {
		organizationSlug: string;
		conversationSlug: string;
		statementId: string;
		number: number;
		status: string;
		canModerate: boolean;
	} = $props();
	let denying = $state(false);
	let reason = $state('');
	let busy = $state(false);
	let message = $state('');
	let failed = $state(false);
	const reasonId = $derived(`denial-reason-${statementId}`);

	async function submit(decision: 'published' | 'rejected') {
		if (
			busy ||
			!canModerate ||
			(status !== 'draft' && status !== 'published') ||
			(status === 'published' && decision !== 'rejected')
		)
			return;
		busy = true;
		message = '';
		failed = false;
		try {
			await moderateStatement({
				organizationSlug,
				conversationSlug,
				statementId,
				decision,
				expectedStatus: status,
				rejectionType: decision === 'rejected' ? 'other' : '',
				rejectionComment: decision === 'rejected' ? reason : ''
			});
			denying = false;
			reason = '';
			message =
				decision === 'published'
					? m.conversation_admin_moderation_published()
					: m.conversation_admin_moderation_rejected();
			await invalidateAll();
		} catch {
			failed = true;
			message = m.conversation_admin_moderation_update_error();
		} finally {
			busy = false;
		}
	}
</script>

<div class="min-w-0 whitespace-normal [overflow-wrap:anywhere]">
	{#if canModerate && (status === 'draft' || status === 'published')}
		<div
			role="group"
			aria-label={m.conversation_admin_moderation_group({ number })}
			aria-busy={busy}
		>
			{#if denying}
				<form
					class="grid gap-2"
					onsubmit={(event) => {
						event.preventDefault();
						void submit('rejected');
					}}
				>
					<label for={reasonId} class="text-xs font-medium"
						>{m.conversation_admin_moderation_reason_for({ number })}</label
					>
					<Textarea
						id={reasonId}
						bind:value={reason}
						required
						maxlength={2000}
						rows={2}
						disabled={busy}
					/>
					<p class="text-xs text-muted-foreground">
						{m.conversation_admin_moderation_reason_history()}
					</p>
					<div class="flex justify-end gap-1.5">
						<Button type="submit" size="sm" variant="destructive" disabled={busy || !reason.trim()}
							>{m.conversation_admin_moderation_deny_opinion()}</Button
						>
						<Button
							type="button"
							size="sm"
							variant="outline"
							disabled={busy}
							onclick={() => {
								denying = false;
								reason = '';
							}}>{m.organization_admin_cancel()}</Button
						>
					</div>
				</form>
			{:else}
				<div class="flex flex-wrap justify-end gap-1.5">
					{#if status === 'draft'}
						<Button type="button" size="sm" disabled={busy} onclick={() => submit('published')}
							>{m.conversation_admin_moderation_confirm()}</Button
						>
					{/if}
					<Button
						type="button"
						size="sm"
						variant="outline"
						disabled={busy}
						onclick={() => {
							denying = true;
							message = '';
						}}>{m.conversation_admin_moderation_deny()}</Button
					>
				</div>
			{/if}
		</div>
	{/if}
	{#if message}
		<p
			class={`mt-2 text-xs ${failed ? 'text-destructive' : 'text-muted-foreground'}`}
			role={failed ? 'alert' : 'status'}
		>
			{message}
		</p>
	{/if}
</div>
