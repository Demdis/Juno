<script lang="ts">
	import HashIcon from '@lucide/svelte/icons/hash';
	import PercentIcon from '@lucide/svelte/icons/percent';
	import { Button } from '$lib/components/ui/button';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import * as m from '$lib/paraglide/messages';
	import type { PublicReportVoteDisplay } from '$lib/public-report/contracts';

	/**
	 * Per-result switch between vote percentages and absolute vote counts. The icon shows the mode
	 * the button switches to; the accessible name stays constant and `aria-pressed` carries the
	 * state, as recommended for toggle buttons.
	 */
	let {
		display,
		ontoggle,
		class: className = ''
	}: {
		display: PublicReportVoteDisplay;
		ontoggle: () => void;
		class?: string;
	} = $props();

	const showingCounts = $derived(display === 'counts');
	const hint = $derived(
		showingCounts
			? m.conversation_report_votes_show_percentages()
			: m.conversation_report_votes_show_counts()
	);
</script>

<Tooltip.Provider delayDuration={300}>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					type="button"
					variant="ghost"
					size="icon-xs"
					data-slot="vote-display-toggle"
					class={['text-muted-foreground', className]}
					aria-label={m.conversation_report_votes_show_counts()}
					aria-pressed={showingCounts}
					onclick={ontoggle}
				>
					{#key showingCounts}
						<span
							class="inline-flex animate-in duration-200 fade-in-0 zoom-in-75 spin-in-90 motion-reduce:animate-none"
						>
							{#if showingCounts}
								<PercentIcon class="size-3.5" aria-hidden="true" />
							{:else}
								<HashIcon class="size-3.5" aria-hidden="true" />
							{/if}
						</span>
					{/key}
				</Button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{hint}</Tooltip.Content>
	</Tooltip.Root>
</Tooltip.Provider>
