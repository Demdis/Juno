<script lang="ts" module>
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';

	export type ActivityMetric = 'statements' | 'votes' | 'participants';
	export type ActivitySeries = 'all' | 'clustered' | 'unclustered';

	export type ActivityPoint = {
		at: number;
		statements: number;
		votes: number;
		participants: number;
		clusteredVotes: number;
		unclusteredVotes: number;
		clusteredParticipants: number;
		unclusteredParticipants: number;
	};

	export const activityMetrics: ActivityMetric[] = ['votes', 'participants', 'statements'];
	export const activitySeries: ActivitySeries[] = ['all', 'clustered', 'unclustered'];

	/** Only votes and participants can be split by membership in the published clustering. */
	export const activityMetricHasBreakdown = (metric: ActivityMetric) => metric !== 'statements';

	/**
	 * Breakdown series styles shared by the chart, tooltip, and legend. The total stays in neutral
	 * ink; clustered and unclustered use a validated blue/orange pair (CVD ΔE ≥ 20 on both themes),
	 * and unclustered is also dashed so identity never depends on color alone.
	 */
	export const activitySeriesStyles: Record<
		ActivitySeries,
		{ stroke: string; fill: string; width: number; dash?: string }
	> = {
		all: { stroke: 'stroke-foreground', fill: 'fill-foreground', width: 2.5 },
		clustered: { stroke: 'stroke-[#2f78b0]', fill: 'fill-[#2f78b0]', width: 2 },
		unclustered: {
			stroke: 'stroke-[#d0601f]',
			fill: 'fill-[#d0601f]',
			width: 2,
			dash: '6 4'
		}
	};

	export const activityMetricLabel = (metric: ActivityMetric) => {
		if (metric === 'votes') return m.organization_admin_activity_metric_votes();
		if (metric === 'participants') return m.organization_admin_activity_metric_participants();
		return m.organization_admin_activity_metric_statements();
	};

	export const activitySeriesLabel = (series: ActivitySeries) => {
		if (series === 'clustered') return m.organization_admin_activity_series_clustered();
		if (series === 'unclustered') return m.organization_admin_activity_series_unclustered();
		return m.organization_admin_activity_series_all();
	};

	export const activityValue = (
		point: ActivityPoint,
		metric: ActivityMetric,
		series: ActivitySeries
	) => {
		if (metric === 'votes') {
			if (series === 'clustered') return point.clusteredVotes;
			if (series === 'unclustered') return point.unclusteredVotes;
		}
		if (metric === 'participants') {
			if (series === 'clustered') return point.clusteredParticipants;
			if (series === 'unclustered') return point.unclusteredParticipants;
		}
		return point[metric];
	};
</script>

<script lang="ts">
	import { getContext } from 'svelte';
	import type { Readable } from 'svelte/store';

	type LayerCakeContext = {
		data: Readable<ActivityPoint[]>;
		xGet: Readable<(point: ActivityPoint) => number>;
		xScale: Readable<(value: number) => number>;
		width: Readable<number>;
		height: Readable<number>;
	};

	/**
	 * One metric at a time on a single y-scale. `series` lists the visible breakdown series in
	 * legend order; callers pass only `all` when no clustering is published.
	 */
	let { metric, series }: { metric: ActivityMetric; series: ActivitySeries[] } = $props();

	const { data, xGet, xScale, width, height } = getContext<LayerCakeContext>('LayerCake');
	const visibleSeries = $derived(series.length > 0 ? series : (['all'] as ActivitySeries[]));
	const value = (point: ActivityPoint, item: ActivitySeries) => activityValue(point, metric, item);
	const maximum = $derived(
		Math.max(1, ...$data.flatMap((point) => visibleSeries.map((item) => value(point, item))))
	);
	const ticks = $derived([...new Set([0, Math.round(maximum / 2), maximum])]);

	const timeLabels = $derived.by(() => {
		const first = $data[0]?.at;
		const last = $data.at(-1)?.at;
		if (first === undefined || last === undefined) return [];
		if (last <= first) return [{ at: first, anchor: 'start' as const }];
		return [
			{ at: first, anchor: 'start' as const },
			{ at: first + (last - first) / 2, anchor: 'middle' as const },
			{ at: last, anchor: 'end' as const }
		];
	});
	const spansSeveralDays = $derived(
		$data.length > 0 && $data.at(-1)!.at - $data[0].at > 2 * 24 * 60 * 60 * 1000
	);

	const seriesPaths = $derived(
		Object.fromEntries(
			visibleSeries.map((item) => [item, stepPath((point) => value(point, item))])
		) as Record<ActivitySeries, string>
	);
	const lastPoint = $derived($data.at(-1)!);
	let selectedIndex = $state<number | null>(null);
	const selectedPoint = $derived(selectedIndex === null ? null : ($data[selectedIndex] ?? null));
	const tooltipWidth = 176;
	const tooltipX = $derived(
		selectedPoint ? Math.min(Math.max($xGet(selectedPoint) + 12, 0), $width - tooltipWidth) : 0
	);
	const tooltipHeight = $derived(30 + visibleSeries.length * 18);

	const top = 8;
	const y = (amount: number) => $height - (amount / maximum) * ($height - top);

	function stepPath(read: (point: ActivityPoint) => number) {
		if ($data.length === 0) return '';
		return $data
			.map((point, index) => {
				const x = $xGet(point);
				const yPosition = y(read(point));
				if (index === 0) return `M${x},${yPosition}`;
				return `H${x} V${yPosition}`;
			})
			.join(' ');
	}

	const formatAxisDate = (timestamp: number) =>
		new Intl.DateTimeFormat(
			getLocale(),
			spansSeveralDays
				? { year: 'numeric', month: 'short', day: 'numeric' }
				: { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }
		).format(new Date(timestamp));
	const formatTooltipDate = (timestamp: number) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(timestamp)
		);
	const formatNumber = (amount: number) => new Intl.NumberFormat(getLocale()).format(amount);

	function selectNearestPoint(event: PointerEvent) {
		if (!(event.currentTarget instanceof SVGRectElement)) return;
		const bounds = event.currentTarget.getBoundingClientRect();
		const x = ((event.clientX - bounds.left) / bounds.width) * $width;
		selectedIndex = $data.reduce(
			(nearestIndex, point, index) =>
				Math.abs($xGet(point) - x) < Math.abs($xGet($data[nearestIndex]) - x)
					? index
					: nearestIndex,
			0
		);
	}
</script>

{#each ticks as tick (tick)}
	<line x1="0" x2={$width} y1={y(tick)} y2={y(tick)} class="stroke-border" stroke-dasharray="3 4" />
	<text
		x="-10"
		y={y(tick)}
		class="fill-muted-foreground text-[10px]"
		dominant-baseline="middle"
		text-anchor="end"
	>
		{formatNumber(tick)}
	</text>
{/each}
<text x="-10" y="-12" class="fill-muted-foreground text-[10px] font-medium" text-anchor="start"
	>{activityMetricLabel(metric)}</text
>

{#each visibleSeries as item (item)}
	{@const style = activitySeriesStyles[item]}
	<path
		d={seriesPaths[item]}
		class={style.stroke}
		fill="none"
		stroke-linecap="round"
		stroke-linejoin="round"
		stroke-width={style.width}
		stroke-dasharray={style.dash}
	/>
	<circle
		cx={$xGet(lastPoint)}
		cy={y(value(lastPoint, item))}
		r="4"
		class="fill-background {style.stroke}"
		stroke-width="2"
	/>
{/each}

<rect
	x="0"
	y="0"
	width={$width}
	height={$height}
	fill="transparent"
	role="presentation"
	aria-hidden="true"
	onpointermove={selectNearestPoint}
	onpointerleave={() => (selectedIndex = null)}
/>

{#if selectedPoint}
	<line
		x1={$xGet(selectedPoint)}
		x2={$xGet(selectedPoint)}
		y1={top}
		y2={$height}
		class="stroke-muted-foreground"
		stroke-dasharray="3 3"
	/>
	{#each visibleSeries as item (item)}
		<circle
			cx={$xGet(selectedPoint)}
			cy={y(value(selectedPoint, item))}
			r="4"
			class="stroke-background {activitySeriesStyles[item].fill}"
			stroke-width="2"
		/>
	{/each}
	<g transform="translate({tooltipX}, 12)" class="pointer-events-none">
		<rect
			width={tooltipWidth}
			height={tooltipHeight}
			rx="8"
			class="fill-background stroke-border"
		/>
		<text x="10" y="18" class="fill-muted-foreground text-[10px]"
			>{formatTooltipDate(selectedPoint.at)}</text
		>
		{#each visibleSeries as item, index (item)}
			{@const style = activitySeriesStyles[item]}
			{@const rowY = 34 + index * 18}
			<line
				x1="10"
				x2="22"
				y1={rowY}
				y2={rowY}
				class={style.stroke}
				stroke-width={style.width}
				stroke-dasharray={style.dash ? '4 2' : undefined}
				stroke-linecap="round"
			/>
			<text x="30" y={rowY + 4} class="fill-foreground text-[11px]">
				<tspan class="font-semibold tabular-nums">{formatNumber(value(selectedPoint, item))}</tspan>
				<tspan class="fill-muted-foreground" dx="4">{activitySeriesLabel(item)}</tspan>
			</text>
		{/each}
	</g>
{/if}

{#each timeLabels as label (label.anchor)}
	<text
		x={$xScale(label.at)}
		y={$height + 24}
		class="fill-muted-foreground text-[10px]"
		text-anchor={label.anchor}
	>
		{formatAxisDate(label.at)}
	</text>
{/each}
