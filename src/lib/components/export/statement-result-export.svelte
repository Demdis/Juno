<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import * as m from '$lib/paraglide/messages';
	import StatementResultExportForm from './statement-result-export-form.svelte';
	import type { StatementResultExportSession } from './statement-result-export.svelte.js';

	let {
		session,
		title,
		description,
		getFilename,
		exportLabel,
		showStatementLabel,
		showLegendLabel
	}: {
		session: StatementResultExportSession;
		title?: string;
		description?: string;
		getFilename?: () => string;
		exportLabel?: string;
		showStatementLabel?: string;
		showLegendLabel?: string;
	} = $props();

	let exporting = $state(false);
	const blocked = $derived(exporting);
	const dialogTitle = $derived(title ?? m.conversation_export_title());
	const dialogDescription = $derived(description ?? m.conversation_export_description());
	const pngLabel = $derived(exportLabel ?? m.conversation_export_png());
	const statementToggleLabel = $derived(
		showStatementLabel ?? m.conversation_export_show_statement()
	);
	const legendToggleLabel = $derived(showLegendLabel ?? m.conversation_export_show_legend());
</script>

<Dialog.Root bind:open={session.open}>
	<Dialog.Content
		class="sm:max-w-3xl"
		showCloseButton={!blocked}
		onEscapeKeydown={(event) => {
			if (blocked) event.preventDefault();
		}}
		onInteractOutside={(event) => {
			if (blocked) event.preventDefault();
		}}
	>
		<Dialog.Header>
			<Dialog.Title>{dialogTitle}</Dialog.Title>
			<Dialog.Description>{dialogDescription}</Dialog.Description>
		</Dialog.Header>

		{#if session.loading}
			<div class="grid gap-4" aria-busy="true">
				<Skeleton class="h-5 w-40" />
				<div class="flex gap-2">
					<Skeleton class="h-9 w-24 rounded-full" />
					<Skeleton class="h-9 w-28 rounded-full" />
					<Skeleton class="h-9 w-28 rounded-full" />
				</div>
				<Skeleton class="h-56 w-full rounded-[22px]" />
			</div>
		{:else if session.error}
			<p class="text-sm text-destructive" role="alert">{session.error}</p>
		{:else if session.source}
			{#key session.source.id}
				<StatementResultExportForm
					source={session.source}
					{getFilename}
					exportLabel={pngLabel}
					showStatementLabel={statementToggleLabel}
					showLegendLabel={legendToggleLabel}
					bind:exporting
				/>
			{/key}
		{/if}
	</Dialog.Content>
</Dialog.Root>
