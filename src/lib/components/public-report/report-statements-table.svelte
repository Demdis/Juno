<script lang="ts">
	import ArrowDownUpIcon from '@lucide/svelte/icons/arrow-down-up';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as m from '$lib/paraglide/messages';
	import type { PublicReportStatementResult } from '$lib/public-report/contracts';
	import {
		sortPublicReportStatements,
		type PublicReportStatementSort
	} from '$lib/public-report/statements';
	import ReportVoteBar from './report-vote-bar.svelte';

	let {
		statements,
		language = 'en'
	}: {
		statements: readonly PublicReportStatementResult[];
		language?: string;
	} = $props();

	let showGroups = $state(false);
	let sort = $state<PublicReportStatementSort>('number-ascending');
	const sortOptions = $derived([
		{ value: 'number-ascending', label: m.conversation_report_sort_ascending() },
		{ value: 'number-descending', label: m.conversation_report_sort_descending() },
		{ value: 'consensuality', label: m.conversation_report_sort_consensuality() }
	] satisfies Array<{ value: PublicReportStatementSort; label: string }>);
	const selectedSortLabel = $derived(
		sortOptions.find((option) => option.value === sort)?.label ?? sortOptions[0].label
	);
	const sorted = $derived(sortPublicReportStatements(statements, sort));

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
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<button
							{...props}
							type="button"
							class="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted"
							aria-label={m.conversation_report_sort_label()}
						>
							<ArrowDownUpIcon class="size-3.5" />
							{selectedSortLabel}
							<ChevronDownIcon class="size-3.5 text-muted-foreground" />
						</button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="min-w-56">
					<DropdownMenu.RadioGroup bind:value={sort}>
						{#each sortOptions as option (option.value)}
							<DropdownMenu.RadioItem value={option.value}>
								{option.label}
							</DropdownMenu.RadioItem>
						{/each}
					</DropdownMenu.RadioGroup>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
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
							{statement.statementNumber}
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
