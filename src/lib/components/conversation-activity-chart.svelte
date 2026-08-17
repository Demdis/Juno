<script lang="ts">
	import { getContext } from 'svelte';
	import type { Readable } from 'svelte/store';

	type ActivityPoint = {
		at: number;
		statements: number;
		votes: number;
	};
	type LayerCakeContext = {
		data: Readable<ActivityPoint[]>;
		xGet: Readable<(point: ActivityPoint) => number>;
		width: Readable<number>;
		height: Readable<number>;
	};

	const { data, xGet, width, height } = getContext<LayerCakeContext>('LayerCake');
	const voteMaximum = $derived(Math.max(1, ...$data.map((point) => point.votes)));
	const statementMaximum = $derived(Math.max(1, ...$data.map((point) => point.statements)));
	const voteTicks = $derived([...new Set([0, Math.round(voteMaximum / 2), voteMaximum])]);
	const statementTicks = $derived([
		...new Set([0, Math.round(statementMaximum / 2), statementMaximum])
	]);
	const labelPoints = $derived(
		$data.length < 3 ? $data : [$data[0], $data[Math.floor($data.length / 2)], $data.at(-1)!]
	);
	const votesPath = $derived(stepPath((point) => point.votes, voteMaximum));
	const statementsPath = $derived(stepPath((point) => point.statements, statementMaximum));
	const lastPoint = $derived($data.at(-1)!);
	let selectedIndex = $state<number | null>(null);
	const selectedPoint = $derived(selectedIndex === null ? null : ($data[selectedIndex] ?? null));
	const tooltipX = $derived(
		selectedPoint ? Math.min(Math.max($xGet(selectedPoint) + 12, 0), $width - 150) : 0
	);

	const top = 8;
	const y = (value: number, maximum: number) => $height - (value / maximum) * ($height - top);

	function stepPath(value: (point: ActivityPoint) => number, maximum: number) {
		if ($data.length === 0) return '';
		return $data
			.map((point, index) => {
				const x = $xGet(point);
				const yPosition = y(value(point), maximum);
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

{#each voteTicks as tick (tick)}
	<line
		x1="0"
		x2={$width}
		y1={y(tick, voteMaximum)}
		y2={y(tick, voteMaximum)}
		class="stroke-border"
		stroke-dasharray="3 4"
	/>
	<text
		x="-10"
		y={y(tick, voteMaximum)}
		class="fill-muted-foreground text-[10px]"
		dominant-baseline="middle"
		text-anchor="end"
	>
		{formatNumber(tick)}
	</text>
{/each}

{#each statementTicks as tick (tick)}
	<text
		x={$width + 10}
		y={y(tick, statementMaximum)}
		fill="#b89400"
		class="text-[10px]"
		dominant-baseline="middle"
	>
		{formatNumber(tick)}
	</text>
{/each}

<path
	d={votesPath}
	class="stroke-foreground"
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
	stroke-width="3"
/>
<path
	d={statementsPath}
	stroke="#f2cb05"
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
	stroke-width="3"
/>

<circle
	cx={$xGet(lastPoint)}
	cy={y(lastPoint.votes, voteMaximum)}
	r="4"
	class="fill-background stroke-foreground"
	stroke-width="2.5"
/>
<circle
	cx={$xGet(lastPoint)}
	cy={y(lastPoint.statements, statementMaximum)}
	r="4"
	class="fill-background"
	stroke="#f2cb05"
	stroke-width="2.5"
/>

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
	<circle
		cx={$xGet(selectedPoint)}
		cy={y(selectedPoint.votes, voteMaximum)}
		r="4"
		class="fill-foreground"
	/>
	<circle
		cx={$xGet(selectedPoint)}
		cy={y(selectedPoint.statements, statementMaximum)}
		r="4"
		fill="#f2cb05"
	/>
	<g transform="translate({tooltipX}, 12)" class="pointer-events-none">
		<rect width="150" height="64" rx="8" class="fill-background stroke-border" />
		<text x="10" y="18" class="fill-muted-foreground text-[10px]"
			>{formatTooltipDate(selectedPoint.at)}</text
		>
		<text x="10" y="39" class="fill-foreground text-[11px]"
			>Votes {formatNumber(selectedPoint.votes)}</text
		>
		<text x="10" y="55" fill="#b89400" class="text-[11px]"
			>Statements {formatNumber(selectedPoint.statements)}</text
		>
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
