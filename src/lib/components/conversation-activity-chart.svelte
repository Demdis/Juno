<script lang="ts">
	import { getContext } from 'svelte';
	import type { Readable } from 'svelte/store';

	export type ActivityMetric = 'statements' | 'votes' | 'participants';

	type ActivityPoint = {
		at: number;
		statements: number;
		votes: number;
		participants: number;
	};
	type LayerCakeContext = {
		data: Readable<ActivityPoint[]>;
		xGet: Readable<(point: ActivityPoint) => number>;
		width: Readable<number>;
		height: Readable<number>;
	};

	const metricStyles: Record<ActivityMetric, { label: string; stroke: string; fill: string }> = {
		statements: { label: 'Statements', stroke: 'stroke-[#f2cb05]', fill: 'fill-[#f2cb05]' },
		votes: { label: 'Votes', stroke: 'stroke-foreground', fill: 'fill-foreground' },
		participants: { label: 'Participants', stroke: 'stroke-brand-river', fill: 'fill-brand-river' }
	};

	let { metrics }: { metrics: ActivityMetric[] } = $props();

	const { data, xGet, width, height } = getContext<LayerCakeContext>('LayerCake');
	const visibleMetrics = $derived(metrics.length > 0 ? metrics : (['votes'] as ActivityMetric[]));
	const maximum = $derived(
		Math.max(1, ...$data.flatMap((point) => visibleMetrics.map((metric) => point[metric])))
	);
	const ticks = $derived([...new Set([0, Math.round(maximum / 2), maximum])]);
	const labelPoints = $derived(
		$data.length < 3 ? $data : [$data[0], $data[Math.floor($data.length / 2)], $data.at(-1)!]
	);
	const seriesPaths = $derived(
		Object.fromEntries(
			visibleMetrics.map((metric) => [metric, stepPath((point) => point[metric], maximum)])
		) as Record<ActivityMetric, string>
	);
	const lastPoint = $derived($data.at(-1)!);
	let selectedIndex = $state<number | null>(null);
	const selectedPoint = $derived(selectedIndex === null ? null : ($data[selectedIndex] ?? null));
	const tooltipX = $derived(
		selectedPoint ? Math.min(Math.max($xGet(selectedPoint) + 12, 0), $width - 168) : 0
	);
	const tooltipHeight = $derived(28 + visibleMetrics.length * 16);

	const top = 8;
	const y = (value: number, currentMaximum: number) =>
		$height - (value / currentMaximum) * ($height - top);

	function stepPath(value: (point: ActivityPoint) => number, currentMaximum: number) {
		if ($data.length === 0) return '';
		return $data
			.map((point, index) => {
				const x = $xGet(point);
				const yPosition = y(value(point), currentMaximum);
				if (index === 0) return `M${x},${yPosition}`;
				return `H${x} V${yPosition}`;
			})
			.join(' ');
	}

	const formatDate = (timestamp: number) =>
		new Intl.DateTimeFormat('en', {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		}).format(new Date(timestamp));
	const formatTooltipDate = (timestamp: number) =>
		new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(timestamp)
		);
	const formatNumber = (value: number) => new Intl.NumberFormat('en').format(value);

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
	<line
		x1="0"
		x2={$width}
		y1={y(tick, maximum)}
		y2={y(tick, maximum)}
		class="stroke-border"
		stroke-dasharray="3 4"
	/>
	<text
		x="-10"
		y={y(tick, maximum)}
		class="fill-muted-foreground text-[10px]"
		dominant-baseline="middle"
		text-anchor="end"
	>
		{formatNumber(tick)}
	</text>
{/each}

{#each visibleMetrics as metric (metric)}
	<path
		d={seriesPaths[metric]}
		class={metricStyles[metric].stroke}
		fill="none"
		stroke-linecap="round"
		stroke-linejoin="round"
		stroke-width="3"
	/>
	<circle
		cx={$xGet(lastPoint)}
		cy={y(lastPoint[metric], maximum)}
		r="4"
		class="fill-background {metricStyles[metric].stroke}"
		stroke-width="2.5"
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
	{#each visibleMetrics as metric (metric)}
		<circle
			cx={$xGet(selectedPoint)}
			cy={y(selectedPoint[metric], maximum)}
			r="4"
			class={metricStyles[metric].fill}
		/>
	{/each}
	<g transform="translate({tooltipX}, 12)" class="pointer-events-none">
		<rect width="168" height={tooltipHeight} rx="8" class="fill-background stroke-border" />
		<text x="10" y="18" class="fill-muted-foreground text-[10px]"
			>{formatTooltipDate(selectedPoint.at)}</text
		>
		{#each visibleMetrics as metric, index (metric)}
			<text x="10" y={36 + index * 16} class="fill-foreground text-[11px]">
				{metricStyles[metric].label}
				{formatNumber(selectedPoint[metric])}
			</text>
		{/each}
	</g>
{/if}

{#each labelPoints as point, index (`${point.at}-${index}`)}
	<text
		x={$xGet(point)}
		y={$height + 24}
		class="fill-muted-foreground text-[10px]"
		text-anchor={point === $data[0] ? 'start' : point === $data.at(-1) ? 'end' : 'middle'}
	>
		{formatDate(point.at)}
	</text>
{/each}
