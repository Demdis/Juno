<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { invalidateAll } from '$app/navigation';
	import {
		getReportOutputOptions,
		saveAnalysisAsReport
	} from '../../../routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/reports/reports.remote';

	let {
		organizationSlug,
		conversationSlug,
		runId,
		outputCardIds = [],
		disabled = false,
		onSaved
	}: {
		organizationSlug: string;
		conversationSlug: string;
		runId: string;
		outputCardIds?: string[];
		disabled?: boolean;
		onSaved?: (report: { id: string; locator: string; path: string }) => void;
	} = $props();
	let open = $state(false);
	let pending = $state(false);
	let name = $state('');
	// New reports start private; publishing is a deliberate choice in this dialog.
	let visibility = $state<'public' | 'private'>('private');
	let selected = $state<string[]>([]);
	let cards = $state<{ id: string; number: number; title: string }[]>([]);
	let message = $state('');
	let savedPath = $state<string | null>(null);
	let saveTarget = $state<{
		organizationSlug: string;
		conversationSlug: string;
		runId: string;
	} | null>(null);
	async function begin() {
		if (pending) return;
		pending = true;
		message = '';
		const target = { organizationSlug, conversationSlug, runId };
		const initialSelection = [...outputCardIds];
		try {
			cards = await getReportOutputOptions({
				organizationSlug: target.organizationSlug,
				conversationSlug: target.conversationSlug
			});
			saveTarget = target;
			selected = initialSelection;
			visibility = 'private';
			open = true;
		} catch {
			message = m.conversation_analysis_workspace_options_error();
		} finally {
			pending = false;
		}
	}
	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (pending || !saveTarget) return;
		pending = true;
		message = '';
		try {
			const report = await saveAnalysisAsReport({
				...saveTarget,
				name,
				visibility,
				outputCardIds: selected
			});
			savedPath = report.path;
			open = false;
			onSaved?.(report);
			await invalidateAll();
		} catch {
			message = m.conversation_analysis_workspace_save_error();
		} finally {
			pending = false;
		}
	}
</script>

<Button type="button" onclick={begin} disabled={disabled || pending}
	>{m.conversation_analysis_workspace_save_title()}</Button
>
{#if savedPath}<p role="status">
		{m.conversation_analysis_workspace_saved()}
		<Button variant="link" href={savedPath}
			>{m.conversation_analysis_workspace_open_report()}</Button
		>
	</p>{/if}
{#if message && !open}<p role="alert">{message}</p>{/if}
<Dialog.Root bind:open>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>{m.conversation_analysis_workspace_save_title()}</Dialog.Title>
			<Dialog.Description>{m.conversation_analysis_workspace_save_description()}</Dialog.Description
			>
		</Dialog.Header>
		<form onsubmit={save} class="grid gap-4">
			<div class="grid gap-2">
				<label for="save-report-name">{m.conversation_analysis_workspace_name()}</label><Input
					id="save-report-name"
					bind:value={name}
					maxlength={200}
					disabled={pending}
				/>
			</div>
			<div class="grid gap-2">
				<label for="save-report-visibility">{m.conversation_admin_reports_visibility_label()}</label
				>
				<select
					id="save-report-visibility"
					class="rounded-md border bg-background p-2"
					bind:value={visibility}
					disabled={pending}
					><option value="public">{m.conversation_admin_reports_visibility_public()}</option><option
						value="private">{m.conversation_admin_reports_visibility_private()}</option
					></select
				>
			</div>
			<fieldset disabled={pending} class="grid gap-2">
				<legend>{m.conversation_analysis_workspace_optional_output()}</legend>
				<p class="text-sm text-muted-foreground">
					{m.conversation_analysis_workspace_publication_guidance()}
				</p>
				{#each cards as card (card.id)}<label class="flex items-center gap-2"
						><input type="checkbox" value={card.id} bind:group={selected} />{card.title ||
							m.conversation_analysis_workspace_card_number({ number: card.number })}</label
					>{/each}
			</fieldset>
			{#if message}<p role="alert">{message}</p>{/if}
			<Dialog.Footer
				><Button type="button" variant="outline" onclick={() => (open = false)} disabled={pending}
					>{m.conversation_analysis_workspace_cancel()}</Button
				><Button type="submit" disabled={pending}
					>{m.conversation_analysis_workspace_save_report()}</Button
				></Dialog.Footer
			>
		</form>
	</Dialog.Content>
</Dialog.Root>
