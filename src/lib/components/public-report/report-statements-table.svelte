<script lang="ts">
	import ArrowDownUpIcon from '@lucide/svelte/icons/arrow-down-up';
	import * as m from '$lib/paraglide/messages';
	import type { PublicReportStatementResult } from '$lib/public-report/contracts';
	import ReportVoteBar from './report-vote-bar.svelte';

	let {
		statements,
		language = 'en'
	}: {
		statements: readonly PublicReportStatementResult[];
		language?: string;
	} = $props();

	let showGroups = $state(false);
	let descending = $state(false);
	const sorted = $derived(
		[...statements].sort((a, b) =>
			descending ? b.consensusRank - a.consensusRank : a.consensusRank - b.consensusRank
		)
	);

	function textForLanguage(statement: PublicReportStatementResult) {
		return (
			statement.translations.find((translation) => translation.language === language)?.text ??
			statement.text
		);
	}
</script>

<section
	data-slot="report-statements-table"
	class="border-t border-dashed border-border px-6 py-12 sm:px-10 lg:px-16 lg:py-16"
	aria-labelledby="report-statements-heading"
>
	<div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
		<div>
			<p class="text-xs font-bold tracking-[0.14em] text-primary uppercase">
				{m.conversation_report_statements_eyebrow()}
			</p>
			<h2 id="report-statements-heading" class="mt-2 font-serif text-4xl sm:text-5xl">
				{m.conversation_report_statements_title()}
			</h2>
			<p class="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
				{m.conversation_report_statements_description()}
			</p>
		</div>
		<div class="flex flex-col items-start gap-3 text-sm sm:items-end">
			<label class="inline-flex cursor-pointer items-center gap-2 text-foreground">
				<input
					type="checkbox"
					bind:checked={showGroups}
					class="size-4 rounded border-border accent-primary focus-visible:ring-2 focus-visible:ring-ring"
				/>
				{m.conversation_report_show_group_voting()}
			</label>
			<button
				type="button"
				class="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted"
				onclick={() => (descending = !descending)}
				aria-label={m.conversation_report_reverse_order()}
			>
				<ArrowDownUpIcon class="size-3.5" />
				{descending
					? m.conversation_report_sort_descending()
					: m.conversation_report_sort_ascending()}
			</button>
		</div>
	</div>

	<div class="mt-8 overflow-hidden rounded-[18px] border border-border bg-card">
		<div
			class="hidden grid-cols-[52px_minmax(0,1fr)_230px] border-b border-border bg-muted/45 px-5 py-3 text-xs font-semibold text-muted-foreground md:grid"
		>
			<span>#</span>
			<span>{m.conversation_report_statement_column()}</span>
			<span>{m.conversation_report_all_participants_column()}</span>
		</div>
		<ol class="divide-y divide-border">
			{#each sorted as statement (statement.statementId)}
				<li class="px-4 py-5 sm:px-5">
					<div class="grid gap-4 md:grid-cols-[52px_minmax(0,1fr)_230px] md:items-start">
						<span class="text-xs font-semibold text-muted-foreground tabular-nums">
							{statement.consensusRank}
						</span>
						<p class="text-sm leading-6 text-foreground" lang={language}>
							{textForLanguage(statement)}
						</p>
						<ReportVoteBar votes={statement.overall} />
					</div>
					{#if showGroups}
						<div
							class="mt-5 grid gap-3 border-t border-dashed border-border pt-4 sm:grid-cols-2 lg:grid-cols-4 md:ml-[52px]"
						>
							{#each statement.groups as group (group.clusterId)}
								<div class="rounded-xl bg-muted/45 p-3">
									<p class="mb-2 text-xs font-semibold text-foreground">{group.label}</p>
									<ReportVoteBar votes={group} compact />
								</div>
							{/each}
						</div>
					{/if}
				</li>
			{/each}
		</ol>
	</div>
</section>
