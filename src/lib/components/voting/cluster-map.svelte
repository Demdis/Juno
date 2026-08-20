<script lang="ts">
	import {
		clusterColor,
		layoutClusterMap,
		type ClusterMapCluster,
		type ClusterMapPoint
	} from './cluster-map';

	let {
		clusters,
		points,
		me = null,
		title = 'Where participants sit',
		description = 'Each dot is a participant. Nearby dots voted more alike. Your place is marked You.'
	}: {
		clusters: readonly ClusterMapCluster[];
		points: readonly ClusterMapPoint[];
		me?: ClusterMapPoint | null;
		title?: string;
		description?: string;
	} = $props();

	const layout = $derived(layoutClusterMap({ clusters, points, me }));
	const legend = $derived(
		clusters.map((cluster, index) => ({
			id: cluster.id,
			label: cluster.label,
			color: clusterColor(index),
			count:
				points.filter((point) => point.clusterId === cluster.id).length +
				(me?.clusterId === cluster.id ? 1 : 0)
		}))
	);
</script>

<figure data-slot="cluster-map" class="flex w-full max-w-[640px] flex-col gap-3">
	<figcaption class="flex flex-col gap-1">
		<h3 class="text-base leading-6 font-semibold text-foreground">{title}</h3>
		<p class="text-sm leading-5 text-muted-foreground">{description}</p>
	</figcaption>

	{#if layout}
		<svg
			class="aspect-[4/3] w-full rounded-[18px] border border-border bg-card"
			viewBox={layout.viewBox}
			role="img"
			aria-label={`${title}. ${description}`}
		>
			<line
				x1={-layout.width / 2}
				y1="0"
				x2={layout.width / 2}
				y2="0"
				stroke="var(--color-border)"
				stroke-width="1"
				stroke-opacity="0.35"
			/>
			<line
				x1="0"
				y1={-layout.height / 2}
				x2="0"
				y2={layout.height / 2}
				stroke="var(--color-border)"
				stroke-width="1"
				stroke-opacity="0.35"
			/>
			{#each layout.points as point, index (index)}
				<circle cx={point.cx} cy={point.cy} r={layout.radius} fill={point.color} />
			{/each}
			{#each layout.labels as label (label.id)}
				<text
					x={label.cx}
					y={label.cy}
					text-anchor="middle"
					dominant-baseline="middle"
					class="text-[18px] font-semibold"
					style:fill={label.color}>{label.label}</text
				>
			{/each}
			{#if layout.me}
				<circle
					cx={layout.me.cx}
					cy={layout.me.cy}
					r={layout.radius + 3}
					fill="var(--color-card)"
					stroke={layout.me.color}
					stroke-width="3"
				/>
				<circle cx={layout.me.cx} cy={layout.me.cy} r={layout.radius} fill={layout.me.color} />
				<text
					x={layout.me.cx}
					y={layout.youLabelAbove
						? layout.me.cy - layout.radius - 10
						: layout.me.cy + layout.radius + 14}
					text-anchor="middle"
					class="text-[11px] font-bold tracking-wide uppercase"
					style:fill={layout.me.color}>You</text
				>
			{/if}
		</svg>

		<ul class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground" aria-label="Groups">
			{#each legend as cluster (cluster.id)}
				<li class="flex items-center gap-2">
					<span class="size-2.5 rounded-full" style:background={cluster.color}></span>
					<span>{cluster.label}</span>
					<span class="text-muted-foreground">{cluster.count}</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p
			class="rounded-[18px] border border-border bg-muted px-4 py-8 text-center text-sm text-muted-foreground"
			role="status"
		>
			Not enough participants to show groups yet.
		</p>
	{/if}
</figure>
