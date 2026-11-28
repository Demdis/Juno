<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import type { Locale } from '$lib/paraglide/runtime';
	import type { ExportValues } from './export-options';
	import StatementResultBar from './statement-result-bar.svelte';
	import type {
		StatementExportConsensus,
		StatementExportGroup,
		StatementExportLegend
	} from './statement-result';

	let {
		statement,
		number = null,
		groups,
		consensus = null,
		logoUrl = null,
		logoAlt = '',
		showStatement = true,
		showLegend = true,
		showConsensus = true,
		transparent = false,
		values = 'percentages',
		locale,
		legend
	}: {
		statement: string;
		/** Statement number shown before the text in the heading. */
		number?: number | null;
		groups: readonly StatementExportGroup[];
		consensus?: StatementExportConsensus | null;
		logoUrl?: string | null;
		logoAlt?: string;
		showStatement?: boolean;
		showLegend?: boolean;
		showConsensus?: boolean;
		/** Leaves the card surface unpainted so the exported PNG keeps an alpha background. */
		transparent?: boolean;
		values?: ExportValues;
		/** Locale for platform chrome; defaults to the current UI locale. */
		locale?: Locale;
		legend?: StatementExportLegend;
	} = $props();

	const shownConsensus = $derived(showConsensus ? consensus : null);
	const showFooter = $derived(showLegend || Boolean(logoUrl));
	const displayedLegend = $derived(
		legend ?? {
			agree: m.conversation_export_legend_agreed({}, { locale }),
			disagree: m.conversation_export_legend_disagreed({}, { locale }),
			skip: m.conversation_export_legend_skipped({}, { locale })
		}
	);
	const legendItems = $derived([
		{ key: 'agree', label: displayedLegend.agree, swatch: 'bg-vote-agree' },
		{ key: 'disagree', label: displayedLegend.disagree, swatch: 'bg-vote-disagree' },
		{ key: 'skip', label: displayedLegend.skip, swatch: 'bg-muted-foreground/25' }
	] as const);
</script>

<article
	data-slot="statement-result-card"
	class={[
		'rounded-[22px] border border-foreground/15 px-6 py-6 text-card-foreground sm:px-7 sm:py-7',
		!transparent && 'bg-card'
	]}
>
	<div class="grid gap-6">
		{#if showStatement && statement.trim()}
			<h2 class="text-[1.65rem] leading-[1.15] font-bold tracking-tight text-balance">
				{#if number !== null}<span class="text-muted-foreground tabular-nums">{`#${number} `}</span
					>{/if}{statement}
			</h2>
		{/if}

		{#if shownConsensus || groups.length > 0}
			<div class="grid gap-4">
				{#if shownConsensus}
					<StatementResultBar
						label={shownConsensus.label}
						votes={shownConsensus.votes}
						legend={displayedLegend}
						{values}
						{locale}
					/>
				{/if}
				{#each groups as group (group.id)}
					<StatementResultBar
						label={group.label}
						votes={group.votes}
						legend={displayedLegend}
						{values}
						{locale}
					/>
				{/each}
			</div>
		{/if}

		{#if showFooter}
			<footer class="flex items-end justify-between gap-4">
				{#if showLegend}
					<ul class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
						{#each legendItems as item (item.key)}
							<li class="flex items-center gap-2">
								<span class={`size-2.5 rounded-[2px] ${item.swatch}`} aria-hidden="true"></span>
								{item.label}
							</li>
						{/each}
					</ul>
				{:else}
					<span></span>
				{/if}
				{#if logoUrl}
					<img
						src={logoUrl}
						alt={logoAlt}
						class="h-6 w-auto max-w-28 object-contain object-right"
					/>
				{/if}
			</footer>
		{/if}
	</div>
</article>
