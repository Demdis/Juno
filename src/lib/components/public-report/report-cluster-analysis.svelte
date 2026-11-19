<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import * as m from '$lib/paraglide/messages';
	import ClusterMap from '$lib/components/voting/cluster-map.svelte';
	import ClusterStatementCard from '$lib/components/voting/cluster-statement-card.svelte';
	import { clusterColorById, formatClusterLabel } from '$lib/components/voting/cluster-map';
	import { clusterStatementTextForLanguage } from '$lib/conversation-voting/cluster-statement-results';
	import type { ClusterStatementGroupVoteCounts } from '$lib/conversation-voting/contracts';
	import type { PublicReportResult } from '$lib/public-report/contracts';

	let {
		report,
		language = 'en',
		personalizedMap = true,
		showVoteCounts = false
	}: {
		report: PublicReportResult;
		language?: string;
		personalizedMap?: boolean;
		/** Initial display of each card's detail face; viewers flip cards individually. */
		showVoteCounts?: boolean;
	} = $props();

	const expandedGroups = new SvelteSet<string>();
	const colorClusters = $derived(
		report.clusters.map((cluster) => ({
			...cluster,
			label: formatClusterLabel(cluster, (id) => m.conversation_cluster_group_label({ id }))
		}))
	);
	const groups = $derived(report.statementResults.groups);
	const groupWidthClass = $derived(
		groups.length <= 1
			? 'lg:max-w-sm'
			: groups.length === 2
				? 'lg:max-w-2xl'
				: groups.length === 3
					? 'lg:max-w-4xl'
					: 'lg:max-w-none'
	);
	const groupColumnsClass = $derived(
		groups.length <= 1
			? 'lg:grid-cols-1'
			: groups.length === 2
				? 'lg:grid-cols-2'
				: groups.length === 3
					? 'lg:grid-cols-3'
					: 'lg:grid-cols-4'
	);
	const connectorLines = $derived(
		groups.map((group, index) => ({
			id: group.clusterId,
			x: ((index + 0.5) / groups.length) * 1000,
			left: `${((index + 0.5) / groups.length) * 100}%`,
			color: clusterColorById(colorClusters, group.clusterId)
		}))
	);
	const consensusStatements = $derived(report.statementResults.consensusStatements.slice(0, 3));
	const consensusGridClass = $derived(
		consensusStatements.length <= 1
			? 'mx-auto max-w-md md:grid-cols-1'
			: consensusStatements.length === 2
				? 'mx-auto max-w-3xl md:grid-cols-2'
				: 'md:grid-cols-3'
	);

	const initialVoteDisplay = $derived(showVoteCounts ? 'counts' : 'percentages');
	const voteCountsByStatement = $derived.by(() => {
		const participants = new Map(
			report.clusters.map((cluster) => [cluster.id, cluster.participantCount])
		);
		return new Map<string, ClusterStatementGroupVoteCounts[]>(
			report.statements.map((statement) => [
				statement.statementId,
				statement.groups.map((group) => ({
					clusterId: group.clusterId,
					agree: group.agree,
					disagree: group.disagree,
					skip: group.skip,
					participants:
						participants.get(group.clusterId) ?? group.agree + group.disagree + group.skip
				}))
			])
		);
	});

	function toggleGroup(id: string) {
		if (expandedGroups.has(id)) expandedGroups.delete(id);
		else expandedGroups.add(id);
	}
</script>

<section data-slot="report-cluster-analysis" class="px-6 py-12 sm:px-10 lg:px-12 lg:py-16">
	<div class="mx-auto max-w-[720px]">
		<ClusterMap
			clusters={report.clusters}
			points={report.map.points}
			me={report.map.me}
			prominentCaption
			title={m.conversation_report_map_title()}
			description={personalizedMap
				? m.conversation_report_map_description()
				: m.conversation_report_map_description_unpersonalized()}
		/>
	</div>

	<div
		class={`mx-auto mt-20 grid items-stretch gap-8 sm:grid-cols-2 lg:gap-5 ${groupWidthClass} ${groupColumnsClass}`}
	>
		{#each groups as group (group.clusterId)}
			{@const label = formatClusterLabel({ id: group.clusterId, label: group.label }, (id) =>
				m.conversation_cluster_group_label({ id })
			)}
			{@const expanded = expandedGroups.has(group.clusterId)}
			<section class="flex min-w-0 flex-col" aria-label={label}>
				<!-- Group colors stay in fills (swatch, dots, bars); text stays black so yellow reads. -->
				<h2 class="flex items-center gap-3 font-heading text-3xl leading-tight">
					<span
						aria-hidden="true"
						class="size-5 shrink-0 rounded-full"
						style:background-color={clusterColorById(colorClusters, group.clusterId)}
					></span>
					{label}
				</h2>
				<div class="mt-5 flex flex-col gap-4">
					{#if group.statements.length === 0}
						<p
							class="flex min-h-32 items-center rounded-[16px] border border-dashed border-border bg-muted/40 p-5 text-sm leading-6 text-muted-foreground"
						>
							{m.conversation_report_group_without_defining_statement()}
						</p>
					{/if}
					{#each expanded ? group.statements : group.statements.slice(0, 1) as statement, statementIndex (statement.statementId)}
						<div
							in:slide={{
								axis: 'y',
								delay: prefersReducedMotion.current ? 0 : Math.max(0, statementIndex - 1) * 70,
								duration: prefersReducedMotion.current ? 0 : 260
							}}
							out:slide={{
								axis: 'y',
								delay: prefersReducedMotion.current
									? 0
									: Math.max(0, group.statements.length - statementIndex - 1) * 70,
								duration: prefersReducedMotion.current ? 0 : 220
							}}
						>
							<ClusterStatementCard
								variant="group"
								text={clusterStatementTextForLanguage(statement, language)}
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
								voteCounts={voteCountsByStatement.get(statement.statementId)}
								{initialVoteDisplay}
							/>
						</div>
					{/each}
				</div>
				{#if group.statements.length > 1}
					<button
						type="button"
						class="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
						onclick={() => toggleGroup(group.clusterId)}
						aria-expanded={expanded}
					>
						{expanded ? m.conversation_report_show_fewer() : m.conversation_report_show_more()}
						{#if expanded}<ChevronUpIcon class="size-3" />{:else}<ChevronDownIcon
								class="size-3"
							/>{/if}
					</button>
				{/if}
			</section>
		{/each}
	</div>

	{#if groups.length > 1}
		<div class={`relative mx-auto mt-10 hidden h-40 w-full lg:block ${groupWidthClass}`}>
			<svg
				class="absolute inset-0 h-full w-full"
				viewBox="0 0 1000 160"
				preserveAspectRatio="none"
				aria-hidden="true"
			>
				{#each connectorLines as line (line.id)}
					<path d={`M${line.x} 8 L500 94`} fill="none" stroke={line.color} stroke-width="2" />
				{/each}
				<path
					d="M500 94 V157"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-dasharray="5 5"
				/>
				<path d="m493 150 7 8 7-8" fill="none" stroke="currentColor" stroke-width="2" />
			</svg>
			{#each connectorLines as line (line.id)}
				<span
					class="absolute top-2 size-3 rounded-full"
					style:left={line.left}
					style:background={line.color}
					style:transform="translate(-50%, -50%)"
					aria-hidden="true"
				></span>
			{/each}
		</div>
	{/if}

	<section class="mt-14 lg:mt-8" aria-labelledby="report-consensus-heading">
		<div class="text-center">
			<h2 id="report-consensus-heading" class="font-heading text-4xl text-balance sm:text-5xl">
				{m.conversation_report_shared_ground_title()}
			</h2>
			<p class="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
				{m.conversation_report_shared_ground_description()}
			</p>
		</div>
		<div class={`mt-9 grid gap-5 ${consensusGridClass}`}>
			{#each consensusStatements as statement (statement.statementId)}
				<div
					class="rounded-[18px] rounded-bl-none border border-dashed border-primary/45 bg-primary/[0.025] p-1"
				>
					<ClusterStatementCard
						variant="consensus"
						text={clusterStatementTextForLanguage(statement, language)}
						groups={statement.groups}
						clusters={colorClusters}
						meanAgreementPercentage={statement.meanAgreementPercentage}
						voteCounts={voteCountsByStatement.get(statement.statementId)}
						{initialVoteDisplay}
						fill
					/>
				</div>
			{/each}
		</div>
	</section>
</section>
