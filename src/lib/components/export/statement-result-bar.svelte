<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import type { Locale } from '$lib/paraglide/runtime';
	import type { ExportValues } from './export-options';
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
		legend = defaultStatementExportLegend,
		values = 'percentages',
		locale
	}: {
		label: string;
		votes: StatementExportVotes;
		legend?: StatementExportLegend;
		/** Counts show each segment's votes with its share, plus the row's vote total. */
		values?: ExportValues;
		/** Locale for numbers and the vote total; defaults to the current UI locale. */
		locale?: Locale;
	} = $props();

	const segments = $derived(statementExportSegments(votes));
	const columns = $derived(statementExportGridTemplate(segments));
	const summary = $derived(statementExportRowSummary(label, segments, legend));
	const counts = $derived(values === 'counts');
	const total = $derived(votes.agree + votes.disagree + votes.skip);
	const formatCount = (value: number) => value.toLocaleString(locale);
	const segmentText = (segment: { count: number; percent: number }) =>
		counts ? `${formatCount(segment.count)} (${segment.percent}%)` : `${segment.percent}%`;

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
	// Count labels such as "1,234 (56%)" need more room before they fit inside a segment.
	const insideClass = $derived(counts ? '@min-[6.5rem]:inline' : '@min-[2.75rem]:inline');
	const belowClass = $derived(counts ? '@min-[6.5rem]:hidden' : '@min-[2.75rem]:hidden');
</script>

<div data-slot="statement-result-bar" class="grid gap-1">
	<p class="text-sm font-medium text-muted-foreground">
		{counts
			? `${label} · ${m.conversation_report_votes_total({ count: total }, { locale })}`
			: label}
	</p>
	{#if segments.length === 0}
		<div class="h-9 rounded-[3px] bg-muted" aria-label={summary}></div>
	{:else}
		<div role="img" aria-label={summary}>
			<div class="grid h-9 gap-0.5" style:grid-template-columns={columns}>
				{#each segments as segment (segment.key)}
					<div
						class={`@container flex items-center justify-center overflow-hidden rounded-[3px] ${segmentClass[segment.key]}`}
					>
						<span class={`hidden text-sm font-bold whitespace-nowrap tabular-nums ${insideClass}`}>
							{segmentText(segment)}
						</span>
					</div>
				{/each}
			</div>
			<div class="grid gap-0.5" style:grid-template-columns={columns} aria-hidden="true">
				{#each segments as segment (segment.key)}
					<div class="@container text-center">
						<span
							class={`mt-1 block text-[11px] leading-3 font-semibold tabular-nums ${belowClass} ${overflowClass[segment.key]}`}
						>
							{counts ? formatCount(segment.count) : `${segment.percent}%`}
						</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
