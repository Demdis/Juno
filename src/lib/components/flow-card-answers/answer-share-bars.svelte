<script lang="ts">
	import type { FlowCardAnswerDistributionItem } from '$lib/conversation-flow/answer-summary';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { distributionItemLabel, formatPercent } from './format';

	/**
	 * Horizontal single-hue bars for option shares. Every bar is direct-labeled with its count and
	 * share, so the values never depend on hover. The full track is everyone who answered the card.
	 */
	let {
		items,
		limit
	}: {
		items: FlowCardAnswerDistributionItem[];
		/** Show only the largest `limit` items and fold the rest into a summary line. */
		limit?: number;
	} = $props();

	const sorted = $derived(
		limit === undefined ? items : [...items].sort((left, right) => right.count - left.count)
	);
	const visible = $derived(limit === undefined ? sorted : sorted.slice(0, limit));
	const hidden = $derived(limit === undefined ? [] : sorted.slice(limit));
	const width = (share: number) => `${Math.min(Math.max(share * 100, share > 0 ? 1.5 : 0), 100)}%`;
</script>

<ul class="grid gap-3" data-slot="answer-share-bars">
	{#each visible as item (item.key)}
		<li class="grid gap-1.5">
			<div class="flex items-baseline justify-between gap-3 text-sm">
				<span class="min-w-0 break-words" class:italic={item.unlisted}>
					{distributionItemLabel(item)}
					{#if item.unlisted}
						<span class="text-xs text-muted-foreground not-italic"
							>{m.conversation_admin_answers_removed_option()}</span
						>
					{/if}
				</span>
				<span class="shrink-0 tabular-nums text-muted-foreground">
					<span class="font-medium text-foreground">{formatPercent(item.share)}</span>
					<span aria-hidden="true">·</span>
					{item.count.toLocaleString(getLocale())}
				</span>
			</div>
			<div class="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
				<div class="h-full rounded-r-full bg-chart-4" style:width={width(item.share)}></div>
			</div>
		</li>
	{/each}
</ul>
{#if hidden.length > 0}
	<p class="mt-3 text-xs text-muted-foreground">
		{m.conversation_admin_answers_more_options({ count: hidden.length })}
	</p>
{/if}
