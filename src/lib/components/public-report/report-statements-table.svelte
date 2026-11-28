<script lang="ts">
	import { untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import ArrowDownUpIcon from '@lucide/svelte/icons/arrow-down-up';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { DownloadSimpleIcon } from 'phosphor-svelte';
	import {
		StatementResultExport,
		StatementResultExportSession,
		type ExportLanguageOption,
		type StatementResultExportSource
	} from '$lib/components/export';
	import { Button } from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as m from '$lib/paraglide/messages';
	import type {
		PublicReportStatementResult,
		PublicReportVoteDisplay
	} from '$lib/public-report/contracts';
	import {
		sortPublicReportStatements,
		type PublicReportStatementSort
	} from '$lib/public-report/statements';
	import ReportVoteBar from './report-vote-bar.svelte';
	import VoteDisplayToggle from './vote-display-toggle.svelte';
	import { statementResultExportSource, statementTextForLanguage } from './statement-export-source';

	let {
		statements,
		language = 'en',
		languages = [],
		logoUrl = null,
		logoAlt = '',
		showGroupsInitially = false,
		showVoteCounts = false,
		detailedSorting = false
	}: {
		statements: readonly PublicReportStatementResult[];
		language?: string;
		/** Languages the report offers; exports can be rendered in any of them. */
		languages?: readonly ExportLanguageOption[];
		logoUrl?: string | null;
		logoAlt?: string;
		showGroupsInitially?: boolean;
		showVoteCounts?: boolean;
		detailedSorting?: boolean;
	} = $props();

	let showGroups = $state(untrack(() => showGroupsInitially));
	let sort = $state<PublicReportStatementSort>('number-ascending');
	/** Statements the viewer flipped away from the default display; local, never persisted. */
	const flippedStatements = new SvelteSet<string>();
	const defaultVoteDisplay = $derived<PublicReportVoteDisplay>(
		showVoteCounts ? 'counts' : 'percentages'
	);
	const exporter = new StatementResultExportSession();
	const groups = $derived(statements[0]?.groups ?? []);
	const sortOptions = $derived.by(() => {
		const options: Array<{ value: PublicReportStatementSort; label: string }> = [
			{ value: 'number-ascending', label: m.conversation_report_sort_ascending() },
			{ value: 'number-descending', label: m.conversation_report_sort_descending() },
			{ value: 'consensuality', label: m.conversation_report_sort_consensuality() }
		];
		if (!detailedSorting) return options;
		options.push(
			{ value: 'least-consensual', label: m.conversation_report_sort_least_consensual() },
			{ value: 'most-agree', label: m.conversation_report_sort_most_agree() },
			{ value: 'most-disagree', label: m.conversation_report_sort_most_disagree() },
			{ value: 'most-skip', label: m.conversation_report_sort_most_skip() }
		);
		for (const group of groups) {
			options.push(
				{
					value: `group:${group.clusterId}:agree`,
					label: m.conversation_report_sort_group_agree({ group: group.label })
				},
				{
					value: `group:${group.clusterId}:disagree`,
					label: m.conversation_report_sort_group_disagree({ group: group.label })
				},
				{
					value: `group:${group.clusterId}:skip`,
					label: m.conversation_report_sort_group_skip({ group: group.label })
				}
			);
		}
		return options;
	});
	const selectedSortLabel = $derived(
		sortOptions.find((option) => option.value === sort)?.label ?? sortOptions[0].label
	);
	const sorted = $derived(sortPublicReportStatements(statements, sort));

	function textForLanguage(statement: PublicReportStatementResult) {
		return statementTextForLanguage(statement, language);
	}

	function voteDisplayFor(statementId: string): PublicReportVoteDisplay {
		if (!flippedStatements.has(statementId)) return defaultVoteDisplay;
		return defaultVoteDisplay === 'counts' ? 'percentages' : 'counts';
	}

	function toggleVoteDisplay(statementId: string) {
		if (flippedStatements.has(statementId)) flippedStatements.delete(statementId);
		else flippedStatements.add(statementId);
	}

	function exportSource(statement: PublicReportStatementResult): StatementResultExportSource {
		return statementResultExportSource(statement, {
			language,
			languages,
			values: voteDisplayFor(statement.statementId),
			logoUrl,
			logoAlt
		});
	}
</script>

<section
	data-slot="report-statements-table"
	class="border-t border-dashed border-border px-6 py-12 sm:px-10 lg:px-12 lg:py-16"
	aria-labelledby="report-statements-heading"
>
	<div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
		<div>
			<h2 id="report-statements-heading" class="font-heading text-4xl sm:text-5xl">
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
							class="inline-flex select-none items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:bg-muted"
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
			class="hidden grid-cols-[52px_minmax(0,1fr)_230px_56px] border-b border-border bg-muted/45 px-5 py-3 text-xs font-semibold text-muted-foreground md:grid"
		>
			<span>#</span>
			<span>{m.conversation_report_statement_column()}</span>
			<span>{m.conversation_report_all_participants_column()}</span>
			<span class="sr-only">{m.conversation_export_action()}</span>
		</div>
		<ol class="divide-y divide-border">
			{#each sorted as statement (statement.statementId)}
				{@const voteDisplay = voteDisplayFor(statement.statementId)}
				<li class="px-4 py-5 sm:px-5" data-vote-display={voteDisplay}>
					<div
						class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 md:grid-cols-[52px_minmax(0,1fr)_230px_56px] md:gap-4"
					>
						<span
							class="self-center text-xs font-semibold text-muted-foreground tabular-nums md:self-start"
						>
							{statement.statementNumber}
						</span>
						<div
							class="flex justify-end gap-0.5 md:col-start-4 md:row-start-1 md:pt-0.5"
							data-statement-actions
						>
							<VoteDisplayToggle
								display={voteDisplay}
								ontoggle={() => toggleVoteDisplay(statement.statementId)}
							/>
							<Button
								variant="ghost"
								size="icon-xs"
								class="text-muted-foreground"
								aria-label={m.conversation_export_action()}
								onclick={() => void exporter.openWith(() => exportSource(statement))}
							>
								<DownloadSimpleIcon class="size-3.5" />
							</Button>
						</div>
						<p class="col-span-2 text-sm leading-6 text-foreground md:col-span-1" lang={language}>
							{textForLanguage(statement)}
						</p>
						<div class="col-span-2 md:col-span-1">
							<ReportVoteBar votes={statement.overall} display={voteDisplay} />
						</div>
					</div>
					{#if showGroups}
						<div
							class="mt-5 grid gap-3 border-t border-dashed border-border pt-4 sm:grid-cols-2 lg:grid-cols-4 md:ml-[52px]"
						>
							{#each statement.groups as group (group.clusterId)}
								<div class="rounded-xl bg-muted/45 p-3">
									<p class="mb-2 text-xs font-semibold text-foreground">{group.label}</p>
									<ReportVoteBar votes={group} compact display={voteDisplay} />
								</div>
							{/each}
						</div>
					{/if}
				</li>
			{/each}
		</ol>
	</div>
</section>

<StatementResultExport session={exporter} />
