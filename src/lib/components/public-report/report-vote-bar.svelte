<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import type { PublicReportVoteBreakdown } from '$lib/public-report/contracts';
	import { publicReportVotePercentages } from '$lib/public-report/map';

	let {
		votes,
		compact = false,
		showCounts = false
	}: {
		votes: PublicReportVoteBreakdown;
		compact?: boolean;
		showCounts?: boolean;
	} = $props();

	const percentages = $derived(publicReportVotePercentages(votes));
	const percent = (value: number) => Math.round(value * 100);
</script>

<div data-slot="report-vote-bar" class="min-w-32">
	<div
		class="flex w-full overflow-hidden rounded-full bg-muted"
		class:h-2={compact}
		class:h-2.5={!compact}
		aria-hidden="true"
	>
		<div class="bg-success" style:width={`${percentages.agree * 100}%`}></div>
		<div class="bg-destructive" style:width={`${percentages.disagree * 100}%`}></div>
		<div class="bg-muted-foreground/30" style:width={`${percentages.skip * 100}%`}></div>
	</div>
	<div class="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] leading-4 tabular-nums">
		<span class="text-success">
			{showCounts
				? m.conversation_report_agree_count({
						count: votes.agree,
						percentage: percent(percentages.agree)
					})
				: m.conversation_report_agree_percent({ percentage: percent(percentages.agree) })}
		</span>
		<span class="text-destructive">
			{showCounts
				? m.conversation_report_disagree_count({
						count: votes.disagree,
						percentage: percent(percentages.disagree)
					})
				: m.conversation_report_disagree_percent({ percentage: percent(percentages.disagree) })}
		</span>
		<span class="text-muted-foreground">
			{showCounts
				? m.conversation_report_skip_count({
						count: votes.skip,
						percentage: percent(percentages.skip)
					})
				: m.conversation_report_skip_percent({ percentage: percent(percentages.skip) })}
		</span>
	</div>
</div>
