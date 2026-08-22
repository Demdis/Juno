<script lang="ts">
	import {
		defaultStatementExportLegend,
		statementExportGridTemplate,
		statementExportRowSummary,
		statementExportSegments,
		type StatementExportLegend,
		type StatementExportVotes
	} from './statement-result';

	let {
		label,
		votes,
		legend = defaultStatementExportLegend
	}: {
		label: string;
		votes: StatementExportVotes;
		legend?: StatementExportLegend;
	} = $props();

	const segments = $derived(statementExportSegments(votes));
	const columns = $derived(statementExportGridTemplate(segments));
	const summary = $derived(statementExportRowSummary(label, segments, legend));

	const segmentClass = {
		agree: 'bg-success text-success-foreground',
		disagree: 'bg-destructive text-destructive-foreground',
		skip: 'bg-muted-foreground/25 text-foreground'
	} as const;
	const overflowClass = {
		agree: 'text-success',
		disagree: 'text-destructive',
		skip: 'text-muted-foreground'
	} as const;
</script>

<div data-slot="statement-result-bar" class="grid gap-1">
	<p class="text-sm font-medium text-muted-foreground">{label}</p>
	{#if segments.length === 0}
		<div class="h-9 rounded-[3px] bg-muted" aria-label={summary}></div>
	{:else}
		<div role="img" aria-label={summary}>
			<div class="grid h-9 gap-0.5" style:grid-template-columns={columns}>
				{#each segments as segment (segment.key)}
					<div
						class={`@container flex items-center justify-center overflow-hidden rounded-[3px] ${segmentClass[segment.key]}`}
					>
						<span class="hidden text-sm font-bold tabular-nums @min-[2.75rem]:inline">
							{segment.percent}%
						</span>
					</div>
				{/each}
			</div>
			<div class="grid gap-0.5" style:grid-template-columns={columns} aria-hidden="true">
				{#each segments as segment (segment.key)}
					<div class="@container text-center">
						<span
							class={`mt-1 block text-[11px] leading-3 font-semibold tabular-nums @min-[2.75rem]:hidden ${overflowClass[segment.key]}`}
						>
							{segment.percent}%
						</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
