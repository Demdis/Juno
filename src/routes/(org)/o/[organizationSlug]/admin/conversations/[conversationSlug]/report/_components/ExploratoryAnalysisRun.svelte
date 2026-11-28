<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { frozenWorkspaceForm, workspaceHref, workspaceForm } from './analysis-workspace';
	import {
		DownloadReportBundle,
		ReportClusterAnalysis,
		ReportStatementsTable
	} from '$lib/components/public-report';
	import { VotingLanguageSelector } from '$lib/components/voting';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { conversationLanguageOptions } from '$lib/conversation-languages';
	import * as m from '$lib/paraglide/messages';
	import { getLocale, isLocale, setLocale } from '$lib/paraglide/runtime';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import FileChartColumnIcon from '@lucide/svelte/icons/file-chart-column';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import { useInterval } from 'runed';
	import { untrack } from 'svelte';
	import AggregateCardOutput from '$lib/components/report-configuration/aggregate-card-output.svelte';
	import SaveAnalysisReportDialog from '$lib/components/report-configuration/save-analysis-report-dialog.svelte';
	import ExploratoryAnalysisForm from './ExploratoryAnalysisForm.svelte';
	import { getExploratoryAnalysisRunState } from '../runs/[runId]/run.remote';
	import type { PageProps } from '../runs/[runId]/$types';

	let { data, form }: Pick<PageProps, 'data' | 'form'> = $props();
	let restoration = $state(0);
	let view = $state<'run' | 'canonical'>('run');
	const runState = getExploratoryAnalysisRunState(
		untrack(() => ({
			organizationSlug: data.organization.slug,
			conversationSlug: data.conversation.slug,
			runId: data.run.id
		}))
	);
	const languages = $derived(
		conversationLanguageOptions.filter((language) =>
			[data.conversation.defaultLanguage, ...data.conversation.additionalLanguages].includes(
				language.code
			)
		)
	);
	let selectedLanguage = $state(
		untrack(() =>
			languages.some((language) => language.code === getLocale())
				? getLocale()
				: data.conversation.defaultLanguage
		)
	);
	const currentRunState = $derived(
		runState.current ?? {
			status: data.run.status,
			errorCode: data.run.errorCode,
			completedAt: data.run.completedAt
		}
	);
	const exploratoryReport = $derived(data.report);
	const selectedReport = $derived(view === 'run' ? exploratoryReport : data.canonicalReport);
	let loadingResult = $state(false);
	const pending = $derived(
		loadingResult || ['pending', 'dispatched', 'processing'].includes(currentRunState.status)
	);
	let refreshInFlight = false;
	const poller = useInterval(1000, {
		immediate: untrack(() => pending),
		callback: async () => {
			if (refreshInFlight) return;
			refreshInFlight = true;
			try {
				await runState.refresh();
				const refreshed = runState.current;
				if (refreshed && !['pending', 'dispatched', 'processing'].includes(refreshed.status)) {
					poller.pause();
					loadingResult = true;
					await invalidateAll();
					loadingResult = false;
				}
			} catch {
				// A transient request failure should not replace the running state or stop polling.
			} finally {
				refreshInFlight = false;
			}
		}
	});
	const exploreHref = $derived(
		workspaceHref(
			resolve(
				`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/report/explore` as `/o/${string}/admin/conversations/${string}/report/explore`
			),
			page.url.search
				? workspaceForm(page.url.searchParams)
				: frozenWorkspaceForm(data.run.configuration ?? {})
		)
	);
	const formatNumber = (value: number) => new Intl.NumberFormat(getLocale()).format(value);
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);
	const delta = (value: number, baseline: number | undefined) =>
		baseline === undefined ? null : value - baseline;
	const formatDelta = (value: number | null) =>
		value === null
			? '—'
			: value === 0
				? '±0'
				: value > 0
					? `+${formatNumber(value)}`
					: formatNumber(value);

	const resultReady = $derived(
		!pending &&
			currentRunState.status !== 'failed' &&
			currentRunState.status !== 'insufficient-data' &&
			Boolean(exploratoryReport)
	);
	const bundleContext = () => ({
		source: {
			kind: 'exploratory-run' as const,
			run: {
				id: data.run.id,
				status: currentRunState.status,
				requestedAt: data.run.requestedAt,
				completedAt: currentRunState.completedAt,
				targetInputVersion: data.run.targetInputVersion,
				targetVoteVersion: data.run.targetVoteVersion
			}
		},
		organization: { slug: data.organization.slug },
		conversation: { slug: data.conversation.slug, title: data.conversation.title },
		configuration: data.bundleConfiguration
	});

	async function chooseLanguage(language: string) {
		if (isLocale(language)) await setLocale(language);
		selectedLanguage = language;
	}
</script>

<svelte:head>
	<title>{m.conversation_admin_explore_page_title({ conversation: data.conversation.title })}</title
	>
</svelte:head>

<div class="mt-8 space-y-6">
	<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<!-- exploreHref appends only validated workspace fields to a resolve()-owned path. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href={exploreHref}
				class="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
				><ArrowLeftIcon class="size-4" /> {m.conversation_admin_explore_back()}</a
			>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<h2 class="mt-3 text-2xl font-semibold tracking-tight">
				{m.conversation_admin_explore_run_title()}
			</h2>
			<p class="mt-2 text-sm text-muted-foreground">
				{m.conversation_admin_explore_run_summary({
					date: formatDate(data.run.requestedAt),
					voteVersion: data.run.targetVoteVersion,
					sources: data.run.selectedSourceCount,
					statements: data.run.statementWeightCount
				})}
				{#if data.run.selectedChannelCount > 0}
					· {m.conversation_admin_explore_channel_count({ count: data.run.selectedChannelCount })}
				{/if}
				{#if data.run.cardAnswerFilterCount > 0}
					· {m.conversation_admin_report_config_condition_count({
						count: data.run.cardAnswerFilterCount
					})}
				{/if}
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			{#if resultReady && exploratoryReport}
				<DownloadReportBundle
					report={exploratoryReport}
					language={selectedLanguage}
					{languages}
					filenameStem={`${data.conversation.slug}-custom-analysis-${data.run.id.slice(0, 8)}`}
					bundle={bundleContext}
					size="sm"
				/>
			{/if}
			<VotingLanguageSelector
				{languages}
				currentLanguage={selectedLanguage}
				onchange={chooseLanguage}
			/>
		</div>
	</header>

	{#if data.canEdit && data.configurationOptions && data.run.configuration}
		<!-- History must reset controls even when the validated values equal the last load.
		     Ordinary shallow edits and unrelated reads keep the existing controls/focus. -->
		{#key JSON.stringify([data.workspace, form, restoration])}
			<ExploratoryAnalysisForm
				sources={data.configurationOptions.sources}
				channels={data.configurationOptions.channels}
				statements={data.configurationOptions.statements}
				flowCards={data.configurationOptions.flowCards}
				initialConfiguration={form?.configuration ??
					data.workspace?.configuration ??
					data.run.configuration}
				initialOutputCardIds={form?.outputCardIds ?? data.workspace?.outputCardIds}
				message={form?.message}
				onrestored={() => restoration++}
				compact
			/>
		{/key}
	{/if}

	{#if data.canEdit && resultReady}
		<SaveAnalysisReportDialog
			organizationSlug={data.organization.slug}
			conversationSlug={data.conversation.slug}
			runId={data.run.id}
			outputCardIds={page.url.searchParams.getAll('outputCardId')}
		/>
	{/if}

	{#if pending}
		<section class="rounded-3xl border bg-card px-6 py-12 text-center" aria-live="polite">
			<LoaderCircleIcon class="mx-auto size-10 animate-spin text-primary" />
			<h3 class="mt-5 text-xl font-semibold">
				{m.conversation_admin_explore_running_title()}
			</h3>
			<p class="mt-2 text-sm text-muted-foreground">
				{m.conversation_admin_explore_running_description()}
			</p>
		</section>
	{:else if currentRunState.status === 'failed' || currentRunState.status === 'insufficient-data'}
		<section class="rounded-3xl border bg-card px-6 py-12 text-center">
			<FileChartColumnIcon class="mx-auto size-10 text-muted-foreground" />
			<h3 class="mt-5 text-xl font-semibold">
				{currentRunState.status === 'insufficient-data'
					? m.conversation_admin_explore_insufficient_title()
					: m.conversation_admin_explore_failed_title()}
			</h3>
			<p class="mt-2 text-sm text-muted-foreground">
				{m.conversation_admin_explore_failed_description()}
			</p>
		</section>
	{:else if exploratoryReport}
		<section
			class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
			aria-label={m.conversation_admin_explore_comparison_label()}
		>
			{#each [[m.conversation_admin_analysis_participants(), exploratoryReport.summary.participantCount, data.canonicalReport?.summary.participantCount], [m.conversation_admin_analysis_clustered(), exploratoryReport.summary.participantsClustered, data.canonicalReport?.summary.participantsClustered], [m.conversation_admin_analysis_votes(), exploratoryReport.summary.voteCount, data.canonicalReport?.summary.voteCount], [m.conversation_admin_analysis_statements(), exploratoryReport.summary.statementCount, data.canonicalReport?.summary.statementCount], [m.conversation_admin_analysis_groups(), exploratoryReport.summary.clusterCount, data.canonicalReport?.summary.clusterCount]] as metric (metric[0])}
				<Card.Root>
					<Card.Header class="pb-1"><Card.Description>{metric[0]}</Card.Description></Card.Header>
					<Card.Content
						><p class="text-2xl font-semibold tabular-nums">{formatNumber(metric[1] as number)}</p>
						<p class="text-xs text-muted-foreground">
							{m.conversation_admin_explore_delta({
								delta: formatDelta(delta(metric[1] as number, metric[2] as number | undefined))
							})}
						</p></Card.Content
					>
				</Card.Root>
			{/each}
		</section>

		<div class="flex flex-wrap gap-2">
			<Button variant={view === 'run' ? 'default' : 'outline'} onclick={() => (view = 'run')}
				>{m.conversation_admin_explore_result_tab()}</Button
			>
			<Button
				variant={view === 'canonical' ? 'default' : 'outline'}
				onclick={() => (view = 'canonical')}
				disabled={!data.canonicalReport}>{m.conversation_admin_explore_canonical_tab()}</Button
			>
		</div>

		{#if selectedReport}
			{#if view === 'run' && data.cardOutputs}
				<AggregateCardOutput output={data.cardOutputs} />
			{/if}
			<article class="w-full min-w-0 overflow-hidden rounded-[28px] border bg-card">
				<ReportClusterAnalysis
					report={selectedReport}
					language={selectedLanguage}
					personalizedMap={false}
					showVoteCounts
				/>
				<ReportStatementsTable
					statements={selectedReport.statements}
					language={selectedLanguage}
					{languages}
					showGroupsInitially
					showVoteCounts
					detailedSorting
				/>
			</article>
		{:else}
			<p class="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
				{m.conversation_admin_explore_no_canonical()}
			</p>
		{/if}
	{:else}
		<section class="rounded-3xl border bg-card px-6 py-12 text-center">
			<h3 class="text-xl font-semibold">
				{m.conversation_admin_explore_result_unavailable()}
			</h3>
		</section>
	{/if}
</div>
