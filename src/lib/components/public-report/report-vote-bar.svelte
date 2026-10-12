<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import type {
		PublicReportVoteBreakdown,
		PublicReportVoteDisplay
	} from '$lib/public-report/contracts';
	import { publicReportVotePercentages } from '$lib/public-report/map';

	let {
		votes,
		compact = false,
		display = 'percentages'
	}: {
		votes: PublicReportVoteBreakdown;
		compact?: boolean;
		display?: PublicReportVoteDisplay;
	} = $props();

	const percentages = $derived(publicReportVotePercentages(votes));
	const total = $derived(votes.agree + votes.disagree + votes.skip);
	const percent = (value: number) => Math.round(value * 100);
	const formatCount = (value: number) => value.toLocaleString(getLocale());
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
	{#key display}
		<div
			class="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] leading-4 tabular-nums"
			in:fly={{ y: 3, duration: prefersReducedMotion.current ? 0 : 180 }}
		>
			{#if display === 'counts'}
				<span class="text-success">
					{m.conversation_report_votes_agree_count_percent({
						count: formatCount(votes.agree),
						percentage: percent(percentages.agree)
					})}
				</span>
				<span class="text-destructive">
					{m.conversation_report_votes_disagree_count_percent({
						count: formatCount(votes.disagree),
						percentage: percent(percentages.disagree)
					})}
				</span>
				<span class="text-muted-foreground">
					{m.conversation_report_votes_skip_count_percent({
						count: formatCount(votes.skip),
						percentage: percent(percentages.skip)
					})}
				</span>
				<span class="font-medium text-foreground">
					{m.conversation_report_votes_total({ count: total })}
				</span>
			{:else}
				<span class="text-success">
					{m.conversation_report_agree_percent({ percentage: percent(percentages.agree) })}
				</span>
				<span class="text-destructive">
					{m.conversation_report_disagree_percent({ percentage: percent(percentages.disagree) })}
				</span>
				<span class="text-muted-foreground">
					{m.conversation_report_skip_percent({ percentage: percent(percentages.skip) })}
				</span>
			{/if}
		</div>
	{/key}
</div>
