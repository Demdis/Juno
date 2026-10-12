<script lang="ts">
	import CardAnswerFiltersField from '$lib/components/report-configuration/card-answer-filters-field.svelte';
	import StatementWeightsField from '$lib/components/report-configuration/statement-weights-field.svelte';
	import type { StatementOption } from '$lib/components/report-configuration/statement-search';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import type { FilterableFlowCard } from '$lib/conversation-flow/card-answer-filter';
	import * as m from '$lib/paraglide/messages';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import { Debounced } from 'runed';
	import { untrack } from 'svelte';

	type SourceOption = { id: string; name: string; status: string };
	type Configuration = {
		sourceIds?: string[];
		statementWeights?: { statementId: string; weight: number }[];
		cardAnswerFilters?: { flowCardId: string; values?: string[]; includeOther?: boolean }[];
	};

	let {
		sources,
		statements,
		flowCards = [],
		initialConfiguration = {},
		message,
		compact = false
	}: {
		sources: SourceOption[];
		statements: StatementOption[];
		flowCards?: FilterableFlowCard[];
		initialConfiguration?: Configuration;
		message?: string;
		compact?: boolean;
	} = $props();

	let sourceSearch = $state('');
	const debouncedSourceSearch = new Debounced(() => sourceSearch, 250);
	let selectedSourceIds = $state<string[]>(
		untrack(() => [...(initialConfiguration.sourceIds ?? [])])
	);

	const filteredSources = $derived(
		sources
			.filter((source) => {
				const query = debouncedSourceSearch.current.trim().toLocaleLowerCase();
				return (
					selectedSourceIds.includes(source.id) ||
					(query && source.name.toLocaleLowerCase().includes(query))
				);
			})
			.slice(0, 12)
	);
</script>

<Card.Root>
	<Card.Header class={compact ? 'pb-4' : undefined}>
		<Card.Title>
			{compact
				? m.conversation_admin_explore_adjust_title()
				: m.conversation_admin_explore_new_title()}
		</Card.Title>
		<Card.Description>
			{compact
				? m.conversation_admin_explore_adjust_description()
				: m.conversation_admin_explore_new_description()}
		</Card.Description>
	</Card.Header>
	<Card.Content>
		<form method="POST" action="?/run" class="space-y-5">
			{#if message}
				<p
					class="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
					role="alert"
				>
					{message}
				</p>
			{/if}

			<div class="grid gap-5 lg:grid-cols-2">
				<fieldset class="space-y-3">
					<div>
						<legend class="font-medium">{m.conversation_admin_explore_participants_title()}</legend>
						<p class="text-sm text-muted-foreground">
							{m.conversation_admin_explore_participants_hint({ count: selectedSourceIds.length })}
						</p>
					</div>
					<Label for="analysis-source-search" class="sr-only"
						>{m.conversation_admin_reports_search_sources()}</Label
					>
					<Input
						id="analysis-source-search"
						bind:value={sourceSearch}
						placeholder={m.conversation_admin_reports_search_sources()}
					/>
					{#if filteredSources.length > 0}
						<div class="grid max-h-48 gap-2 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
							{#each filteredSources as source (source.id)}
								<label
									class="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5 hover:bg-muted"
								>
									<input
										type="checkbox"
										name="sourceId"
										value={source.id}
										bind:group={selectedSourceIds}
									/>
									<span class="min-w-0 truncate">{source.name}</span>
								</label>
							{/each}
						</div>
					{:else}
						<p
							class="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground"
						>
							{m.conversation_admin_explore_source_search_hint()}
						</p>
					{/if}
				</fieldset>
				<fieldset class="space-y-3 lg:col-start-1">
					<div>
						<legend class="font-medium"
							>{m.conversation_admin_report_config_conditions_title()}</legend
						>
						<p class="text-sm text-muted-foreground">
							{m.conversation_admin_report_config_conditions_hint()}
						</p>
					</div>
					<CardAnswerFiltersField
						{flowCards}
						initialFilters={initialConfiguration.cardAnswerFilters}
						idPrefix="explore-card-answer"
					/>
				</fieldset>

				<fieldset class="space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
					<div>
						<legend class="font-medium">{m.conversation_admin_explore_weights_title()}</legend>
						<p class="text-sm text-muted-foreground">
							{m.conversation_admin_report_config_weights_hint()}
						</p>
					</div>
					<StatementWeightsField
						{statements}
						initialWeights={initialConfiguration.statementWeights}
						idPrefix="explore-weight"
					/>
				</fieldset>
			</div>

			<div class="flex items-center justify-end gap-4 border-t pt-4">
				<Button type="submit">
					<FlaskConicalIcon class="size-4" />
					{compact
						? m.conversation_admin_explore_rerun_action()
						: m.conversation_admin_explore_run_action()}
				</Button>
			</div>
		</form>
	</Card.Content>
</Card.Root>
