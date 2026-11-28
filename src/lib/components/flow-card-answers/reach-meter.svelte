<script lang="ts">
	import { formatPercent } from './format';

	/** Share of conversation participants who reached a card, as a single-ratio meter. */
	let { responses, participants }: { responses: number; participants: number } = $props();

	const share = $derived(participants > 0 ? Math.min(responses / participants, 1) : 0);
</script>

<div class="flex min-w-28 items-center gap-2" data-slot="reach-meter">
	<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
		<div class="h-full rounded-r-full bg-chart-4" style:width={`${share * 100}%`}></div>
	</div>
	<span class="w-10 text-right text-sm tabular-nums">{formatPercent(share)}</span>
</div>
