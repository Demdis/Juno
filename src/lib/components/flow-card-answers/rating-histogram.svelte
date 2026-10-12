<script lang="ts">
	import * as Tooltip from '$lib/components/ui/tooltip';
	import type { FlowCardAnswerDistributionItem } from '$lib/conversation-flow/answer-summary';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { formatPercent } from './format';

	/**
	 * Single-hue column histogram for rating cards. Columns grow from one baseline, every column
	 * carries its count on the cap, and the scale end labels come from the card configuration.
	 */
	let {
		items,
		lowLabel,
		highLabel,
		compact = false
	}: {
		items: FlowCardAnswerDistributionItem[];
		lowLabel?: string | null;
		highLabel?: string | null;
		compact?: boolean;
	} = $props();

	const maximum = $derived(Math.max(...items.map((item) => item.count), 0));
	const height = (count: number) =>
		maximum > 0 && count > 0 ? `${Math.max((count / maximum) * 100, 3)}%` : '0%';
</script>

<Tooltip.Provider delayDuration={0}>
	<figure data-slot="rating-histogram">
		<div
			class="flex items-end gap-0.5 border-b border-border"
			class:h-24={compact}
			class:h-36={!compact}
		>
			{#each items as item (item.key)}
				<Tooltip.Root>
					<Tooltip.Trigger
						class="group flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						aria-label={m.conversation_admin_answers_rating_bar_label({
							value: item.key,
							count: item.count.toLocaleString(getLocale()),
							percent: formatPercent(item.share)
						})}
					>
						<span class="mb-1 text-[11px] leading-none text-muted-foreground tabular-nums">
							{item.count > 0 ? item.count.toLocaleString(getLocale()) : ''}
						</span>
						<span
							class={[
								'block w-full max-w-6 rounded-t-[4px] transition-opacity group-hover:opacity-80',
								item.unlisted ? 'bg-muted-foreground' : 'bg-chart-4'
							]}
							style:height={height(item.count)}
						></span>
					</Tooltip.Trigger>
					<Tooltip.Content>
						<span class="font-semibold tabular-nums">{item.count.toLocaleString(getLocale())}</span>
						<span class="opacity-80">
							{m.conversation_admin_answers_rating_tooltip({
								value: item.key,
								percent: formatPercent(item.share)
							})}
						</span>
					</Tooltip.Content>
				</Tooltip.Root>
			{/each}
		</div>
		<div class="mt-1 flex gap-0.5" aria-hidden="true">
			{#each items as item (item.key)}
				<span class="min-w-0 flex-1 text-center text-[11px] text-muted-foreground tabular-nums">
					{item.key}
				</span>
			{/each}
		</div>
		{#if lowLabel || highLabel}
			<figcaption class="mt-1 flex justify-between gap-4 text-xs text-muted-foreground">
				<span>{lowLabel ?? ''}</span>
				<span class="text-right">{highLabel ?? ''}</span>
			</figcaption>
		{/if}
	</figure>
</Tooltip.Provider>
