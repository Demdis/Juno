<script lang="ts">
	import { tick } from 'svelte';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import {
		captureElementPngBlob,
		exportLocale,
		ExportOptionsFields,
		ExportPreview,
		exportSurfaceClass,
		initialBundleExportOptions,
		rememberExportOptions,
		StatementResultCard,
		type BundleExportOptions,
		type ExportLanguageOption
	} from '$lib/components/export';
	import { Button, type ButtonSize } from '$lib/components/ui/button';
	import type { ButtonShape } from '$lib/components/ui/button/button.svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import ClusterMap from '$lib/components/voting/cluster-map.svelte';
	import ClusterStatementCard from '$lib/components/voting/cluster-statement-card.svelte';
	import { clusterColorById, formatClusterLabel } from '$lib/components/voting/cluster-map';
	import { clusterStatementTextForLanguage } from '$lib/conversation-voting/cluster-statement-results';
	import { createZip } from '$lib/export/zip';
	import * as m from '$lib/paraglide/messages';
	import type {
		PublicReportResult,
		PublicReportStatementResult
	} from '$lib/public-report/contracts';
	import {
		reportBundleTextFiles,
		type ReportBundleChart,
		type ReportBundleContext
	} from '$lib/public-report/report-bundle';
	import { statementResultExportContent } from './statement-export-source';

	/**
	 * "Download all": opens the shared export options, then renders every chart the report shows
	 * offscreen with those options, captures each one with the same capture path as single
	 * statement exports, and saves them with the chosen data files as a ZIP. The `bundle` context
	 * decides whether configuration is included; pages pass configuration only when their server
	 * load returned it for an authorized caller.
	 */
	let {
		report,
		language,
		languages = [],
		filenameStem,
		bundle,
		size = 'default',
		shape = 'default',
		class: className = ''
	}: {
		report: PublicReportResult;
		language: string;
		/** Languages the report offers (the page's language selector list). */
		languages?: readonly ExportLanguageOption[];
		filenameStem: string;
		bundle: () => ReportBundleContext;
		size?: ButtonSize;
		shape?: ButtonShape;
		/** Classes for the button, e.g. to match neighbouring toolbar controls. */
		class?: string;
	} = $props();

	let open = $state(false);
	let options = $state<BundleExportOptions>(
		initialBundleExportOptions({ language: 'en', languages: [] })
	);
	let rendering = $state(false);
	let progress = $state<{ done: number; total: number } | null>(null);
	let error = $state<string | null>(null);
	let captureRoot: HTMLElement | undefined = $state();

	const locale = $derived(exportLocale(options.language));
	const groupLabel = (id: string) => m.conversation_cluster_group_label({ id }, { locale });
	const statements = $derived(
		report.statements.toSorted((left, right) => left.statementNumber - right.statementNumber)
	);
	const colorClusters = $derived(
		report.clusters.map((cluster) => ({
			...cluster,
			label: formatClusterLabel(cluster, groupLabel)
		}))
	);
	const groups = $derived(
		report.statementResults.groups.filter((group) => group.statements.length > 0)
	);
	const consensusStatements = $derived(report.statementResults.consensusStatements.slice(0, 3));
	/** Bars offered for statement images, labelled in the viewer's current UI language. */
	const barGroups = $derived(
		(statements[0]?.groups ?? []).map((group) => ({
			id: group.clusterId,
			label: formatClusterLabel({ id: group.clusterId, label: group.label }, (id) =>
				m.conversation_cluster_group_label({ id })
			)
		}))
	);
	const configurationIncluded = $derived(bundle().configuration !== null);
	const nothingSelected = $derived(
		!options.includeCharts &&
			!options.includeData &&
			!options.includeReadme &&
			!configurationIncluded
	);
	const previewStatement = $derived(statements[0] ?? null);
	const surface = $derived(exportSurfaceClass(options.background));
	const pad = (value: number) => String(value).padStart(3, '0');

	function statementCard(statement: PublicReportStatementResult) {
		const content = statementResultExportContent(statement, options.language);
		return {
			...content,
			groups: content.groups.filter((group) => !options.hiddenGroupIds.includes(group.id))
		};
	}

	function openDialog() {
		options = initialBundleExportOptions({ language, languages });
		error = null;
		open = true;
	}

	function chartList(root: HTMLElement) {
		const find = (key: string) =>
			root.querySelector<HTMLElement>(`[data-bundle-chart="${CSS.escape(key)}"]`);
		const charts: Array<ReportBundleChart & { element: HTMLElement; omit: string }> = [];
		// Inactive flip-card faces are inert and would be painted mirrored; leave them out.
		const add = (key: string, chart: ReportBundleChart, omit = '[inert]') => {
			const element = find(key);
			if (element) charts.push({ ...chart, element, omit });
		};
		// The map's overlay toggle is an interactive control, not part of the chart.
		add('map', { path: 'charts/00-opinion-map.png', title: 'Opinion map' }, '[inert], button');
		groups.forEach((group, index) =>
			add(`group:${group.clusterId}`, {
				path: `charts/01-group-${index + 1}.png`,
				// Chart titles feed the English README, like the aggregate exports.
				title: `${group.label} – defining statements`
			})
		);
		add('consensus', { path: 'charts/02-shared-ground.png', title: 'Shared ground' });
		for (const statement of statements) {
			add(`statement:${statement.statementId}`, {
				path: `charts/statement-${pad(statement.statementNumber)}.png`,
				title: `Statement #${statement.statementNumber}`
			});
		}
		return charts;
	}

	function save(archive: Uint8Array<ArrayBuffer>) {
		const url = URL.createObjectURL(new Blob([archive], { type: 'application/zip' }));
		const link = document.createElement('a');
		link.href = url;
		link.download = `${filenameStem}.zip`;
		document.body.appendChild(link);
		link.click();
		link.remove();
		setTimeout(() => URL.revokeObjectURL(url), 10_000);
	}

	async function download() {
		if (rendering || nothingSelected) return;
		rendering = true;
		error = null;
		progress = { done: 0, total: 0 };
		rememberExportOptions(options);
		try {
			const images: { path: string; data: Uint8Array }[] = [];
			let charts: Array<ReportBundleChart & { element: HTMLElement; omit: string }> = [];
			if (options.includeCharts) {
				// Mount the offscreen charts, then capture them one at a time to bound memory use.
				await tick();
				if (!captureRoot) throw new Error('Chart renderer is unavailable.');
				charts = chartList(captureRoot);
				progress = { done: 0, total: charts.length };
				for (const chart of charts) {
					const blob = await captureElementPngBlob(chart.element, {
						scale: options.scale,
						omitSelector: chart.omit
					});
					images.push({ path: chart.path, data: new Uint8Array(await blob.arrayBuffer()) });
					progress = { done: images.length, total: charts.length };
				}
			}
			const textFiles = reportBundleTextFiles({
				...bundle(),
				report,
				charts: charts.map(({ path, title }) => ({ path, title })),
				exportedAt: new Date(),
				parts: { data: options.includeData, readme: options.includeReadme },
				chartLanguage: options.language
			});
			save(
				createZip([...Object.entries(textFiles).map(([path, data]) => ({ path, data })), ...images])
			);
			open = false;
		} catch {
			error = m.conversation_export_bundle_error();
		} finally {
			rendering = false;
			progress = null;
		}
	}

	const progressLabel = $derived(
		rendering && progress && progress.total > 0
			? m.conversation_export_bundle_progress({ done: progress.done, total: progress.total })
			: rendering
				? m.conversation_export_bundle_preparing()
				: m.conversation_export_options_bundle_download()
	);
</script>

<div data-slot="download-report-bundle">
	<Button
		type="button"
		variant="outline"
		{size}
		{shape}
		class={className}
		aria-haspopup="dialog"
		title={m.conversation_export_bundle_hint()}
		onclick={openDialog}
	>
		<DownloadIcon data-icon="inline-start" />
		{m.conversation_export_bundle_action()}
	</Button>
</div>

<Dialog.Root bind:open>
	<Dialog.Content
		class="sm:max-w-4xl"
		showCloseButton={!rendering}
		onEscapeKeydown={(event) => {
			if (rendering) event.preventDefault();
		}}
		onInteractOutside={(event) => {
			if (rendering) event.preventDefault();
		}}
	>
		<Dialog.Header>
			<Dialog.Title>{m.conversation_export_options_bundle_title()}</Dialog.Title>
			<Dialog.Description>{m.conversation_export_options_bundle_description()}</Dialog.Description>
		</Dialog.Header>

		<div class="grid gap-5 sm:grid-cols-[15rem_minmax(0,1fr)]">
			<ExportOptionsFields
				bind:options
				{languages}
				overallLabel={m.conversation_export_overall()}
				groups={barGroups}
				bundle
				{configurationIncluded}
			/>

			<div class="grid min-w-0 content-start gap-4 sm:sticky sm:top-0">
				{#if previewStatement}
					{@const card = statementCard(previewStatement)}
					<div class:opacity-50={!options.includeCharts}>
						<ExportPreview
							background={options.background}
							label={m.conversation_export_options_preview()}
							caption={m.conversation_export_options_bundle_preview({
								number: previewStatement.statementNumber
							})}
						>
							<div data-slot="bundle-preview" lang={options.language} class={[surface, 'p-1']}>
								<StatementResultCard
									statement={card.statement}
									number={previewStatement.statementNumber}
									groups={card.groups}
									consensus={card.consensus}
									legend={card.legend}
									showStatement={options.showTitle}
									showLegend={options.showLegend}
									showConsensus={options.showOverall}
									transparent={options.background === 'transparent'}
									values={options.values}
									{locale}
								/>
							</div>
						</ExportPreview>
					</div>
				{/if}

				{#if nothingSelected}
					<p class="text-sm text-muted-foreground" role="status">
						{m.conversation_export_options_nothing_selected()}
					</p>
				{/if}
				{#if error}
					<p class="text-sm text-destructive" role="alert">{error}</p>
				{/if}
				<span class="sr-only" role="status">
					{rendering && progress && progress.total > 0
						? m.conversation_export_bundle_progress({ done: progress.done, total: progress.total })
						: ''}
				</span>

				<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
					<Button variant="outline" disabled={rendering} onclick={() => (open = false)}>
						{m.conversation_export_options_cancel()}
					</Button>
					<Button
						disabled={rendering || nothingSelected}
						aria-busy={rendering}
						onclick={() => void download()}
					>
						{#if rendering}
							<LoaderCircleIcon class="animate-spin" data-icon="inline-start" />
						{:else}
							<DownloadIcon data-icon="inline-start" />
						{/if}
						<span class="tabular-nums">{progressLabel}</span>
					</Button>
				</div>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>

{#if rendering && options.includeCharts}
	<!-- Offscreen render target for chart capture; hidden from assistive technology. -->
	<div
		bind:this={captureRoot}
		aria-hidden="true"
		inert
		lang={options.language}
		class="pointer-events-none fixed top-0 -left-[20000px] grid w-[720px] gap-6 text-foreground"
	>
		{#if report.clusters.length > 0}
			<div data-bundle-chart="map" class={[surface, 'p-6']}>
				<ClusterMap
					clusters={report.clusters}
					points={report.map.points}
					me={null}
					title={m.conversation_report_map_title({}, { locale })}
					description={m.conversation_report_map_description_unpersonalized({}, { locale })}
					showCaption={options.showTitle}
					{locale}
				/>
			</div>
		{/if}
		{#each groups as group (group.clusterId)}
			{@const label = formatClusterLabel({ id: group.clusterId, label: group.label }, groupLabel)}
			<div data-bundle-chart={`group:${group.clusterId}`} class={[surface, 'grid gap-4 p-6']}>
				{#if options.showTitle}
					<h2 class="flex items-center gap-3 font-heading text-3xl leading-tight">
						<span
							aria-hidden="true"
							class="size-5 shrink-0 rounded-full"
							style:background-color={clusterColorById(colorClusters, group.clusterId)}
						></span>
						{label}
					</h2>
				{/if}
				{#each group.statements as statement (statement.statementId)}
					<ClusterStatementCard
						variant="group"
						text={clusterStatementTextForLanguage(statement, options.language)}
						groups={statement.groups}
						clusters={colorClusters}
						groupId={group.clusterId}
						groupLabel={label}
						agreementPercentage={statement.agreementPercentage}
						skipPercentage={statement.skipPercentage}
						agreementCoefficient={statement.agreementCoefficient}
						disagreementCoefficient={statement.disagreementCoefficient}
						skipCoefficient={statement.skipCoefficient}
						accentColor="var(--color-foreground)"
						{locale}
					/>
				{/each}
			</div>
		{/each}
		{#if consensusStatements.length > 0}
			<div data-bundle-chart="consensus" class={[surface, 'grid gap-4 p-6']}>
				{#if options.showTitle}
					<div class="text-center">
						<h2 class="font-heading text-4xl text-balance">
							{m.conversation_report_shared_ground_title({}, { locale })}
						</h2>
						<p class="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
							{m.conversation_report_shared_ground_description({}, { locale })}
						</p>
					</div>
				{/if}
				{#each consensusStatements as statement (statement.statementId)}
					<div
						class="rounded-[18px] rounded-bl-none border border-dashed border-primary/45 bg-primary/[0.025] p-1"
					>
						<ClusterStatementCard
							variant="consensus"
							text={clusterStatementTextForLanguage(statement, options.language)}
							groups={statement.groups}
							clusters={colorClusters}
							meanAgreementPercentage={statement.meanAgreementPercentage}
							fill
							{locale}
						/>
					</div>
				{/each}
			</div>
		{/if}
		{#each statements as statement (statement.statementId)}
			{@const card = statementCard(statement)}
			<div data-bundle-chart={`statement:${statement.statementId}`} class={[surface, 'p-1']}>
				<StatementResultCard
					statement={card.statement}
					number={statement.statementNumber}
					groups={card.groups}
					consensus={card.consensus}
					legend={card.legend}
					showStatement={options.showTitle}
					showLegend={options.showLegend}
					showConsensus={options.showOverall}
					transparent={options.background === 'transparent'}
					values={options.values}
					{locale}
				/>
			</div>
		{/each}
	</div>
{/if}
