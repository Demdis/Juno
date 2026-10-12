<script lang="ts">
	import { untrack } from 'svelte';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { downloadElementPng } from './download-png';
	import ExportOptionsFields from './export-options-fields.svelte';
	import ExportPreview from './export-preview.svelte';
	import { exportLocale, initialChartExportOptions, rememberExportOptions } from './export-options';
	import StatementResultCard from './statement-result-card.svelte';
	import type { StatementResultExportSource } from './statement-result-export.svelte.js';

	let {
		source,
		getFilename,
		exporting = $bindable(false),
		exportLabel = m.conversation_export_png()
	}: {
		source: StatementResultExportSource;
		getFilename?: () => string;
		exporting?: boolean;
		exportLabel?: string;
	} = $props();

	let captureRoot: HTMLElement | undefined = $state();
	let error = $state<string | null>(null);
	// The form is keyed by statement, so the initial options are taken from that statement once.
	let options = $state(
		untrack(() =>
			initialChartExportOptions({
				language: source.language ?? getLocale(),
				languages: source.languages ?? [],
				values: source.values
			})
		)
	);

	const content = $derived(source.localize ? source.localize(options.language) : source);
	const locale = $derived(exportLocale(options.language));
	const visibleGroups = $derived(
		content.groups.filter((group) => !options.hiddenGroupIds.includes(group.id))
	);

	async function exportPng() {
		if (!captureRoot || exporting) return;
		exporting = true;
		error = null;
		rememberExportOptions(options);
		try {
			await downloadElementPng(captureRoot, () => getFilename?.() || source.filename || '');
		} catch {
			error = m.conversation_export_png_error();
		} finally {
			exporting = false;
		}
	}
</script>

<div class="grid gap-5 sm:grid-cols-[15rem_minmax(0,1fr)]">
	<ExportOptionsFields
		bind:options
		languages={source.languages ?? []}
		overallLabel={source.consensus?.label ?? null}
		groups={source.groups}
	/>

	<div class="grid min-w-0 content-start gap-4 sm:sticky sm:top-0">
		<ExportPreview background={options.background} label={m.conversation_export_options_preview()}>
			<div
				bind:this={captureRoot}
				data-slot="export-capture"
				lang={options.language}
				class={[options.background === 'dark' && 'dark', 'text-foreground']}
			>
				<StatementResultCard
					statement={content.statement}
					number={source.number ?? null}
					groups={visibleGroups}
					consensus={content.consensus}
					logoUrl={source.logoUrl}
					logoAlt={source.logoAlt ?? ''}
					legend={content.legend}
					showStatement={options.showTitle}
					showLegend={options.showLegend}
					showConsensus={options.showOverall}
					transparent={options.background === 'transparent'}
					values={options.values}
					{locale}
				/>
			</div>
		</ExportPreview>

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
</div>
