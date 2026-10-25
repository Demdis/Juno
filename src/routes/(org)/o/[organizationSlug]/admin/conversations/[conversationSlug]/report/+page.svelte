<script lang="ts">
	import { untrack } from 'svelte';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import FileChartColumnIcon from '@lucide/svelte/icons/file-chart-column';
	import { MarkdownRenderer } from '$lib/components/markdown';
	import {
		DownloadReportBundle,
		ReportClusterAnalysis,
		ReportStatementsTable
	} from '$lib/components/public-report';
	import { VotingLanguageSelector } from '$lib/components/voting';
	import { formatClusterLabel } from '$lib/components/voting/cluster-map';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import { resolveConversationSurfaceContent } from '$lib/conversation-surface-content';
	import * as m from '$lib/paraglide/messages';
	import { getLocale, isLocale, setLocale } from '$lib/paraglide/runtime';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let selectedLanguage = $state(
		untrack(() =>
			data.languages.some((language) => language.code === getLocale())
				? getLocale()
				: data.conversation.defaultLanguage
		)
	);
	const reportContent = $derived(
		resolveConversationSurfaceContent(
			data.conversation.reportContent,
			selectedLanguage,
			data.conversation.defaultLanguage
		)
	);
	const analysisBaseHref = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/report`
	);
	const exploreHref = $derived(`${analysisBaseHref}/explore`);
	const jsonExportHref = $derived(`${analysisBaseHref}/export.json`);
	const csvExportHref = $derived(`${analysisBaseHref}/statements.csv`);
	const clusteredBySource = $derived(
		new Map(
			data.sourceClusterSummary.map((row) => [
				JSON.stringify([row.sourceId, row.clusterId]),
				row.participantCount
			])
		)
	);

	async function chooseLanguage(language: string) {
		if (isLocale(language)) await setLocale(language);
		selectedLanguage = language;
	}

	const formatNumber = (value: number) => new Intl.NumberFormat(getLocale()).format(value);
	const formatDateTime = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);
	const clusterLabel = (cluster: { id: string; label: string }) =>
		formatClusterLabel(cluster, (id) => m.conversation_cluster_group_label({ id }));
	const sourceClusterCount = (sourceId: string | null, clusterId: string) =>
		clusteredBySource.get(JSON.stringify([sourceId, clusterId])) ?? 0;
	const sourceClusteredTotal = (sourceId: string | null) =>
		data.report?.clusters.reduce(
			(total, cluster) => total + sourceClusterCount(sourceId, cluster.id),
			0
		) ?? 0;
</script>

<div class="mt-8">
	<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">
				{m.organization_admin_conversation_navigation_label()}
			</p>
			<h2 class="mt-1 text-2xl font-semibold tracking-tight">
				{m.conversation_admin_analysis_title()}
			</h2>
			<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
				{m.conversation_admin_analysis_description()}
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			{#if data.report}
				<Button href={jsonExportHref} download variant="outline">
					<DownloadIcon class="size-4" />
					{m.conversation_export_analysis_json()}
				</Button>
				<Button href={csvExportHref} download variant="outline">
					<DownloadIcon class="size-4" />
					{m.conversation_export_analysis_csv()}
				</Button>
				<DownloadReportBundle
					report={data.report}
					language={selectedLanguage}
					languages={data.languages}
					filenameStem={`${data.conversation.slug}-analysis`}
					bundle={() => ({
						source: { kind: 'analysis' },
						organization: { slug: data.organization.slug },
						conversation: { slug: data.conversation.slug, title: data.conversation.title },
						configuration: null
					})}
				/>
			{/if}
			<Button href={exploreHref} variant="outline">
				<FlaskConicalIcon class="size-4" />
				{m.conversation_admin_analysis_explore_action()}
			</Button>
			<VotingLanguageSelector
				languages={data.languages}
				currentLanguage={selectedLanguage}
				onchange={chooseLanguage}
			/>
		</div>
	</header>

	<div class="mt-6">
		{#if data.report}
			{#if reportContent.headerMarkdown}
				<Card.Root class="mb-6">
					<Card.Header>
						<Card.Title>{data.conversation.title}</Card.Title>
					</Card.Header>
					<Card.Content class="prose prose-sm max-w-none text-muted-foreground">
						<MarkdownRenderer markdown={reportContent.headerMarkdown} />
					</Card.Content>
				</Card.Root>
			{/if}

			<section
				class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
				aria-label={m.conversation_admin_analysis_statistics_title()}
			>
				<Card.Root>
					<Card.Header class="pb-2">
						<Card.Description>{m.conversation_admin_analysis_current_voters()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<p class="text-3xl font-semibold tabular-nums">
							{formatNumber(data.conversation.participantCount)}
						</p>
					</Card.Content>
				</Card.Root>
				<Card.Root>
					<Card.Header class="pb-2">
						<Card.Description>{m.conversation_admin_analysis_included()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<p class="text-3xl font-semibold tabular-nums">
							{formatNumber(data.report.summary.participantsClustered)}
						</p>
					</Card.Content>
				</Card.Root>
				<Card.Root>
					<Card.Header class="pb-2">
						<Card.Description>{m.conversation_admin_analysis_statements()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<p class="text-3xl font-semibold tabular-nums">
							{formatNumber(data.report.summary.statementCount)}
						</p>
					</Card.Content>
				</Card.Root>
				<Card.Root>
					<Card.Header class="pb-2">
						<Card.Description>{m.conversation_admin_analysis_rejected()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<p class="text-3xl font-semibold tabular-nums">
							{formatNumber(data.conversation.rejectedStatementCount)}
						</p>
					</Card.Content>
				</Card.Root>
				<Card.Root>
					<Card.Header class="pb-2">
						<Card.Description>{m.conversation_admin_analysis_analyzed_votes()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<p class="text-3xl font-semibold tabular-nums">
							{formatNumber(data.report.summary.voteCount)}
						</p>
					</Card.Content>
				</Card.Root>
				<Card.Root>
					<Card.Header class="pb-2">
						<Card.Description>{m.conversation_admin_analysis_groups()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<p class="text-3xl font-semibold tabular-nums">
							{formatNumber(data.report.summary.clusterCount)}
						</p>
					</Card.Content>
				</Card.Root>
				<Card.Root>
					<Card.Header class="pb-2">
						<Card.Description>{m.conversation_admin_analysis_generated()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<p class="text-base font-semibold">
							<time datetime={data.report.generatedAt}
								>{formatDateTime(data.report.generatedAt)}</time
							>
						</p>
					</Card.Content>
				</Card.Root>
			</section>
			<p class="mt-3 max-w-3xl text-sm text-muted-foreground">
				{m.conversation_admin_analysis_population_help()}
			</p>

			<Card.Root class="mt-6">
				<Card.Header>
					<Card.Title>{m.conversation_admin_analysis_sources_title()}</Card.Title>
					<Card.Description>{m.conversation_admin_analysis_sources_description()}</Card.Description>
				</Card.Header>
				<Card.Content>
					{#if !data.sourcesAvailable}
						<p class="text-sm text-muted-foreground">
							{m.conversation_admin_analysis_sources_restricted()}
						</p>
					{:else if data.sourceSummary.length === 0}
						<div
							class="rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground"
						>
							{m.conversation_admin_analysis_sources_empty()}
						</div>
					{:else}
						<div class="overflow-x-auto rounded-md border">
							<Table.Root>
								<Table.Header>
									<Table.Row>
										<Table.Head>{m.conversation_admin_analysis_source()}</Table.Head>
										<Table.Head class="text-right"
											>{m.conversation_admin_analysis_arrived()}</Table.Head
										>
										<Table.Head class="text-right"
											>{m.conversation_admin_analysis_voters()}</Table.Head
										>
										<Table.Head class="text-right"
											>{m.conversation_admin_analysis_votes()}</Table.Head
										>
										<Table.Head class="text-right"
											>{m.conversation_admin_analysis_statements()}</Table.Head
										>
										<Table.Head class="text-right"
											>{m.conversation_admin_analysis_included()}</Table.Head
										>
										{#each data.report.clusters as cluster (cluster.id)}
											<Table.Head class="whitespace-nowrap text-right"
												>{clusterLabel(cluster)}</Table.Head
											>
										{/each}
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{#each data.sourceSummary as source (source.sourceId)}
										<Table.Row>
											<Table.Cell>
												<div class="flex min-w-44 items-center gap-2">
													<div>
														<p class="font-medium">
															{source.sourceId === null
																? m.conversation_admin_analysis_without_source()
																: source.name}
														</p>
														{#if source.sourceId !== null}
															<code class="text-xs text-muted-foreground">{source.slug}</code>
														{/if}
													</div>
													{#if source.sourceId !== null}
														<Badge variant={source.status === 'active' ? 'default' : 'secondary'}>
															{source.status === 'active'
																? m.organization_sources_active()
																: m.organization_sources_disabled()}
														</Badge>
													{/if}
												</div>
											</Table.Cell>
											<Table.Cell class="text-right tabular-nums"
												>{formatNumber(source.arrivedParticipants)}</Table.Cell
											>
											<Table.Cell class="text-right tabular-nums"
												>{formatNumber(source.votingParticipants)}</Table.Cell
											>
											<Table.Cell class="text-right tabular-nums"
												>{formatNumber(source.validVotes)}</Table.Cell
											>
											<Table.Cell class="text-right tabular-nums"
												>{formatNumber(source.submittedStatements)}</Table.Cell
											>
											<Table.Cell class="text-right font-medium tabular-nums"
												>{formatNumber(sourceClusteredTotal(source.sourceId))}</Table.Cell
											>
											{#each data.report.clusters as cluster (cluster.id)}
												<Table.Cell class="text-right tabular-nums"
													>{formatNumber(
														sourceClusterCount(source.sourceId, cluster.id)
													)}</Table.Cell
												>
											{/each}
										</Table.Row>
									{/each}
								</Table.Body>
							</Table.Root>
						</div>
						<p class="mt-3 text-xs text-muted-foreground">
							{m.conversation_admin_analysis_sources_help()}
						</p>
					{/if}
				</Card.Content>
			</Card.Root>

			<section class="mt-6">
				<div class="mb-4">
					<h3 class="text-xl font-semibold">{m.conversation_admin_analysis_results_title()}</h3>
					<p class="mt-1 text-sm text-muted-foreground">
						{m.conversation_admin_analysis_results_description()}
					</p>
				</div>
				<article class="w-full min-w-0 overflow-hidden rounded-[28px] border bg-card">
					<ReportClusterAnalysis
						report={data.report}
						language={selectedLanguage}
						personalizedMap={false}
						showVoteCounts
					/>
					<ReportStatementsTable
						statements={data.report.statements}
						language={selectedLanguage}
						languages={data.languages}
						showGroupsInitially
						showVoteCounts
						detailedSorting
					/>
				</article>
			</section>
		{:else}
			<section class="rounded-3xl border bg-card px-6 py-12 text-center">
				<div
					class="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
				>
					<FileChartColumnIcon class="size-6" />
				</div>
				<h3 class="mt-6 text-xl font-semibold">
					{m.conversation_admin_analysis_preparing_title()}
				</h3>
				<p class="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
					{m.conversation_admin_analysis_preparing_description()}
				</p>
			</section>
		{/if}
	</div>
</div>
