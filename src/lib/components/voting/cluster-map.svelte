<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import type { Locale } from '$lib/paraglide/runtime';
	import {
		CLUSTER_MAP_ELEMENT_ID,
		formatClusterLabel,
		layoutClusterMap,
		type ClusterMapCluster,
		type ClusterMapPoint
	} from './cluster-map';

	let {
		clusters,
		points,
		me = null,
		title = m.conversation_cluster_map_title(),
		description = m.conversation_cluster_map_description(),
		showCaption = true,
		locale
	}: {
		clusters: readonly ClusterMapCluster[];
		points: readonly ClusterMapPoint[];
		me?: ClusterMapPoint | null;
		title?: string;
		description?: string;
		/** Exports may leave out the title and description above the map. */
		showCaption?: boolean;
		/** Locale for group labels and chrome; defaults to the current UI locale (exports). */
		locale?: Locale;
	} = $props();

	let overlay = $state(true);
	let hoveredId = $state<string | null>(null);

	const localizedClusters = $derived(
		clusters.map((cluster) => ({
			...cluster,
			label: formatClusterLabel(cluster, (id) =>
				m.conversation_cluster_group_label({ id }, { locale })
			)
		}))
	);
	const layout = $derived(layoutClusterMap({ clusters: localizedClusters, points, me }));

	function hover(id: string | null) {
		hoveredId = id;
	}

	function toggleOverlay() {
		overlay = !overlay;
		hover(null);
	}
</script>

<figure
	id={CLUSTER_MAP_ELEMENT_ID}
	data-slot="cluster-map"
	class="mx-auto flex w-full min-w-0 max-w-[640px] scroll-mt-8 flex-col gap-3"
>
	{#if showCaption}
		<figcaption class="mx-auto flex w-full max-w-[600px] flex-col gap-1">
			<h3 class="text-base leading-6 font-normal text-foreground">
				{title}
			</h3>
			<p class="text-sm leading-5 text-muted-foreground">
				{description}
			</p>
		</figcaption>
	{/if}

	{#if layout}
		<div class="mx-auto flex w-full max-w-[600px] flex-col gap-1">
			<svg
				class="aspect-[4/3] w-full rounded-[18px] border border-border bg-card"
				viewBox={layout.viewBox}
				role="img"
				aria-label={`${title}. ${description}`}
				onpointerleave={() => hover(null)}
			>
				<defs>
					{#each layout.outlines as outline, index (outline.id)}
						<filter
							id={`cluster-territory-outline-${index}`}
							x="-10%"
							y="-10%"
							width="120%"
							height="120%"
						>
							<feGaussianBlur in="SourceAlpha" stdDeviation="1.25" result="soft" />
							<feComponentTransfer in="soft" result="shape">
								<feFuncA type="table" tableValues="0 0 0 0.8 1" />
							</feComponentTransfer>
							<feMorphology in="shape" operator="dilate" radius="1.25" result="expanded" />
							<feComposite in="expanded" in2="shape" operator="out" result="edge" />
							<feFlood flood-color={outline.color} flood-opacity="0.9" result="color" />
							<feComposite in="color" in2="edge" operator="in" />
						</filter>
					{/each}
				</defs>
				<rect
					x={-layout.width / 2}
					y={-layout.height / 2}
					width={layout.width}
					height={layout.height}
					fill="transparent"
					role="presentation"
					onpointerenter={() => hover(null)}
				/>
				<line
					x1={-layout.width / 2}
					y1="0"
					x2={layout.width / 2}
					y2="0"
					stroke="var(--border)"
					stroke-width="1"
					stroke-opacity="0.35"
				/>
				<line
					x1="0"
					y1={-layout.height / 2}
					x2="0"
					y2={layout.height / 2}
					stroke="var(--border)"
					stroke-width="1"
					stroke-opacity="0.35"
				/>
				{#if overlay}
					{#each layout.outlines as outline, index (outline.id)}
						{@const active = hoveredId === null || hoveredId === outline.id}
						<path
							d={outline.path}
							fill={outline.color}
							fill-opacity={hoveredId === outline.id ? 0.22 : 0.1}
							opacity={active ? 1 : 0.28}
							style:cursor="pointer"
							role="presentation"
							onpointerenter={() => hover(outline.id)}
						/>
						{#if hoveredId === outline.id}
							<path
								d={outline.outlinePath}
								fill="black"
								filter={`url(#cluster-territory-outline-${index})`}
								style:pointer-events="none"
							/>
						{/if}
					{/each}
				{/if}
				{#each layout.points as point, index (index)}
					{@const active = hoveredId === null || hoveredId === point.clusterId}
					<circle
						cx={point.cx}
						cy={point.cy}
						r={layout.radius}
						fill={point.color}
						opacity={active ? 1 : 0.22}
						style:pointer-events="none"
					/>
				{/each}
				{#each layout.labels as label (label.id)}
					{@const active = hoveredId === null || hoveredId === label.id}
					<text
						x={label.cx}
						y={label.cy}
						text-anchor={label.anchor}
						dominant-baseline="middle"
						class="text-[13px] font-semibold"
						paint-order="stroke"
						stroke-width="4"
						style:stroke="var(--card)"
						opacity={active ? 1 : 0.35}
						style:fill={label.color}
						style:pointer-events="none">{label.label}</text
					>
				{/each}
				{#if layout.me && layout.you}
					<g style:pointer-events="none">
						<circle
							cx={layout.you.cx}
							cy={layout.you.cy}
							r={Math.max(layout.radius + 2.5, 4)}
							fill="var(--color-card)"
							stroke={layout.you.color}
							stroke-width="2.5"
						/>
						<circle
							cx={layout.you.cx}
							cy={layout.you.cy}
							r={Math.max(layout.radius, 1.6)}
							fill={layout.you.color}
						/>
						<rect
							x={layout.you.cx - 16}
							y={layout.you.labelY - 8}
							width="32"
							height="14"
							rx="3"
							fill="var(--color-card)"
							stroke={layout.you.color}
							stroke-width="1"
						/>
						<text
							x={layout.you.cx}
							y={layout.you.labelY}
							text-anchor="middle"
							dominant-baseline="middle"
							class="text-[9px] font-bold tracking-wide uppercase"
							style:fill={layout.you.color}>{m.conversation_cluster_map_you({}, { locale })}</text
						>
					</g>
				{/if}
			</svg>
			{#if layout.outlines.length > 0}
				<button
					type="button"
					class="self-start p-0 text-xs leading-none text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
					onclick={toggleOverlay}
				>
					{overlay
						? m.conversation_cluster_map_hide_overlay()
						: m.conversation_cluster_map_show_overlay()}
				</button>
			{/if}
		</div>
	{:else}
		<p
			class="mx-auto w-full max-w-[600px] rounded-[18px] border border-border bg-muted px-4 py-8 text-center text-sm text-muted-foreground"
			role="status"
		>
			{m.conversation_cluster_map_empty({}, { locale })}
		</p>
	{/if}
</figure>
