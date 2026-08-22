<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import { downloadElementPng } from './download-png';
	import StatementResultCard from './statement-result-card.svelte';
	import type { StatementResultExportSource } from './statement-result-export.svelte.js';

	let {
		source,
		getFilename,
		exporting = $bindable(false),
		exportLabel = m.conversation_export_png(),
		showStatementLabel = m.conversation_export_show_statement(),
		showLegendLabel = m.conversation_export_show_legend()
	}: {
		source: StatementResultExportSource;
		getFilename?: () => string;
		exporting?: boolean;
		exportLabel?: string;
		showStatementLabel?: string;
		showLegendLabel?: string;
	} = $props();

	let captureRoot: HTMLElement | undefined = $state();
	let error = $state<string | null>(null);
	let showStatement = $state(true);
	let showLegend = $state(true);
	let showConsensus = $state(false);
	let hiddenGroupIds = $state<string[]>([]);

	const visibleGroups = $derived(
		source.groups.filter((group) => !hiddenGroupIds.includes(group.id))
	);

	function toggleGroup(id: string) {
		hiddenGroupIds = hiddenGroupIds.includes(id)
			? hiddenGroupIds.filter((groupId) => groupId !== id)
			: [...hiddenGroupIds, id];
	}

	async function exportPng() {
		if (!captureRoot || exporting) return;
		exporting = true;
		error = null;
		try {
			await downloadElementPng(captureRoot, () => getFilename?.() || source.filename || '');
		} catch {
			error = m.conversation_export_png_error();
		} finally {
			exporting = false;
		}
	}
</script>

<div class="grid gap-4">
	<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
		<button
			type="button"
			class="inline-flex items-center gap-2 text-sm font-medium"
			aria-pressed={showStatement}
			onclick={() => (showStatement = !showStatement)}
		>
			<span
				class={`flex size-5 items-center justify-center rounded-md border ${showStatement ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-transparent'}`}
			>
				<CheckIcon class="size-3.5" />
			</span>
			{showStatementLabel}
		</button>
		<button
			type="button"
			class="inline-flex items-center gap-2 text-sm font-medium"
			aria-pressed={showLegend}
			onclick={() => (showLegend = !showLegend)}
		>
			<span
				class={`flex size-5 items-center justify-center rounded-md border ${showLegend ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-transparent'}`}
			>
				<CheckIcon class="size-3.5" />
			</span>
			{showLegendLabel}
		</button>
	</div>

	<div class="flex flex-wrap gap-2">
		{#if source.consensus}
			<button
				type="button"
				class={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium ${showConsensus ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-muted-foreground'}`}
				aria-pressed={showConsensus}
				onclick={() => (showConsensus = !showConsensus)}
			>
				{#if showConsensus}
					<CheckIcon class="size-3.5" />
				{/if}
				{source.consensus.label}
			</button>
		{/if}
		{#each source.groups as group (group.id)}
			{@const selected = !hiddenGroupIds.includes(group.id)}
			<button
				type="button"
				class={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium ${selected ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-muted-foreground'}`}
				aria-pressed={selected}
				onclick={() => toggleGroup(group.id)}
			>
				{#if selected}
					<CheckIcon class="size-3.5" />
				{/if}
				{group.label}
			</button>
		{/each}
	</div>

	<div bind:this={captureRoot} data-slot="export-capture">
		<StatementResultCard
			statement={source.statement}
			groups={visibleGroups}
			consensus={source.consensus}
			logoUrl={source.logoUrl}
			logoAlt={source.logoAlt ?? ''}
			legend={source.legend}
			{showStatement}
			{showLegend}
			{showConsensus}
		/>
	</div>

	{#if error}
		<p class="text-sm text-destructive" role="alert">{error}</p>
	{/if}

	<Button
		class="w-full"
		disabled={exporting}
		aria-busy={exporting}
		onclick={() => void exportPng()}
	>
		<DownloadIcon class="size-4" />
		{exporting ? m.conversation_export_exporting() : exportLabel}
	</Button>
</div>
