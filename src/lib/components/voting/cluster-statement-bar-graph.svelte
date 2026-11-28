<script lang="ts">
	import { clusterColorById, type ClusterMapCluster } from './cluster-map';
	import * as m from '$lib/paraglide/messages';
	import { formatAgreementPercent } from '$lib/conversation-voting/cluster-statement-results';
	import type { ClusterStatementGroupStat } from '$lib/conversation-voting/contracts';

	let {
		groups,
		clusters,
		expanded = false,
		showPercentage = false,
		metric = 'agreement',
		valueLabels
	}: {
		groups: readonly ClusterStatementGroupStat[];
		clusters: readonly Pick<ClusterMapCluster, 'id' | 'label'>[];
		expanded?: boolean;
		showPercentage?: boolean;
		/** `disagreement` hangs pillars from a top baseline so shared disagreement reads at a glance. */
		metric?: 'agreement' | 'disagreement' | 'skip';
		/** Replaces the percentage under each pillar, keyed by cluster id (e.g. vote counts). */
		valueLabels?: ReadonlyMap<string, string>;
	} = $props();

	const pillarWidth = $derived(expanded ? 14 : 6);
	// Count labels such as "12/40" need more room than percentages.
	const pillarPadding = $derived(expanded ? (valueLabels ? 20 : 10) : 3);
	const graphHeight = $derived(expanded ? 80 : 36);
	const width = $derived(
		pillarPadding * 2 + groups.length * pillarWidth + Math.max(0, groups.length - 1) * pillarPadding
	);
	const mapClusters = $derived(
		clusters.map((cluster) => ({
			id: cluster.id,
			label: cluster.label,
			centerX: 0,
			centerY: 0
		}))
	);
</script>

<svg
	{width}
	height={showPercentage ? graphHeight + 14 : graphHeight}
	viewBox={`0 0 ${width} ${showPercentage ? graphHeight + 14 : graphHeight}`}
	role="img"
	aria-label={metric === 'skip'
		? m.conversation_cluster_statement_skip_chart()
		: metric === 'disagreement'
			? m.conversation_cluster_statement_disagreement_chart()
			: m.conversation_cluster_statement_agreement_chart()}
	class="shrink-0 overflow-visible text-foreground"
>
	{#each Array.from({ length: 6 }, (_, index) => index) as row (row)}
		<line
			x1="0"
			y1={(row * graphHeight) / 5}
			x2={width}
			y2={(row * graphHeight) / 5}
			stroke="currentColor"
			stroke-opacity="0.08"
			stroke-width="1"
		/>
	{/each}
	{#each groups as group, index (group.clusterId)}
		{@const percentage =
			metric === 'skip'
				? (group.skipPercentage ?? 0)
				: metric === 'disagreement'
					? 1 - group.percentage
					: group.percentage}
		{@const height = Math.max(0, percentage) * (graphHeight - 4)}
		<rect
			x={pillarPadding + index * (pillarWidth + pillarPadding)}
			y={metric === 'disagreement' ? 2 : graphHeight - height}
			width={pillarWidth}
			{height}
			rx="1"
			fill={clusterColorById(mapClusters, group.clusterId)}
		/>
		{#if showPercentage}
			<text
				x={pillarPadding + index * (pillarWidth + pillarPadding) + pillarWidth / 2}
				y={graphHeight + 11}
				text-anchor="middle"
				class="text-[8px] font-semibold"
				fill={clusterColorById(mapClusters, group.clusterId)}
			>
				{valueLabels?.get(group.clusterId) ?? `${formatAgreementPercent(percentage)}%`}
			</text>
		{/if}
	{/each}
	<rect
		x="0"
		y={metric === 'disagreement' ? 0 : graphHeight - 2}
		{width}
		height="2"
		fill="currentColor"
	/>
</svg>
