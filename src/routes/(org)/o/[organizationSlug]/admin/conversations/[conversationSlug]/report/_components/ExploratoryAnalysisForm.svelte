<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as m from '$lib/paraglide/messages';
	import FlaskConicalIcon from '@lucide/svelte/icons/flask-conical';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import { Debounced } from 'runed';
	import { untrack } from 'svelte';

	type SourceOption = { id: string; name: string; status: string };
	type StatementOption = { id: string; body: string };
	type Configuration = {
		sourceIds?: string[];
		statementWeights?: { statementId: string; weight: number }[];
	};

	let {
		sources,
		statements,
		initialConfiguration = {},
		message,
		compact = false
	}: {
		sources: SourceOption[];
		statements: StatementOption[];
		initialConfiguration?: Configuration;
		message?: string;
		compact?: boolean;
	} = $props();

	let sourceSearch = $state('');
	let statementSearch = $state('');
	const debouncedSourceSearch = new Debounced(() => sourceSearch, 250);
	const debouncedStatementSearch = new Debounced(() => statementSearch, 250);
	let selectedSourceIds = $state<string[]>(
		untrack(() => [...(initialConfiguration.sourceIds ?? [])])
	);
	let weights = $state<Record<string, number | undefined>>(
		untrack(() =>
			Object.fromEntries(
				(initialConfiguration.statementWeights ?? []).map(({ statementId, weight }) => [
					statementId,
					weight
				])
			)
		)
	);
	let selectedWeightIds = $state<string[]>(
		untrack(() =>
			(initialConfiguration.statementWeights ?? []).map(({ statementId }) => statementId)
		)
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
	const weightedStatements = $derived(
		statements.filter((statement) => selectedWeightIds.includes(statement.id))
	);
	const statementMatches = $derived(
		debouncedStatementSearch.current.trim()
			? statements
					.filter(
						(statement) =>
							!weightedStatements.some(({ id }) => id === statement.id) &&
							statement.body
								.toLocaleLowerCase()
								.includes(debouncedStatementSearch.current.trim().toLocaleLowerCase())
					)
					.slice(0, 8)
			: []
	);

	function setWeight(statementId: string, weight: number) {
		weights[statementId] = weight;
		if (!selectedWeightIds.includes(statementId)) selectedWeightIds.push(statementId);
	}

	function updateWeight(statementId: string, event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		weights[statementId] = input.value === '' ? undefined : input.valueAsNumber;
	}

	function resetWeight(statementId: string) {
		weights[statementId] = undefined;
		selectedWeightIds = selectedWeightIds.filter((id) => id !== statementId);
	}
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

				<fieldset class="space-y-3">
					<div>
						<legend class="font-medium">{m.conversation_admin_explore_weights_title()}</legend>
						<p class="text-sm text-muted-foreground">
							{m.conversation_admin_explore_weights_hint({ count: weightedStatements.length })}
						</p>
					</div>

					{#if weightedStatements.length > 0}
						<div class="space-y-2">
							{#each weightedStatements as statement (statement.id)}
								<div
									class="grid gap-2 rounded-md border p-2 sm:grid-cols-[1fr_5rem_auto] sm:items-center"
								>
									<Label for={`weight-${statement.id}`} class="line-clamp-2 font-normal">
										{statement.body}
									</Label>
									<Input
										id={`weight-${statement.id}`}
										name={`weight:${statement.id}`}
										type="number"
										min="0.01"
										max="10"
										step="0.01"
										value={weights[statement.id]}
										oninput={(event) => updateWeight(statement.id, event)}
										aria-label={m.conversation_admin_explore_weight_input({
											statement: statement.body
										})}
									/>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										onclick={() => resetWeight(statement.id)}
										aria-label={m.conversation_admin_explore_weight_reset({
											statement: statement.body
										})}
									>
										<RotateCcwIcon class="size-4" />
									</Button>
								</div>
							{/each}
						</div>
					{/if}

					<Label for="analysis-statement-search" class="sr-only"
						>{m.conversation_admin_reports_search_statements()}</Label
					>
					<Input
						id="analysis-statement-search"
						bind:value={statementSearch}
						placeholder={m.conversation_admin_explore_statement_search()}
					/>
					{#if statementMatches.length > 0}
						<div class="max-h-64 divide-y overflow-y-auto rounded-md border">
							{#each statementMatches as statement (statement.id)}
								<div class="flex items-center justify-between gap-3 p-3">
									<p class="line-clamp-2 min-w-0 text-sm">{statement.body}</p>
									<div class="flex shrink-0 gap-1">
										{#each [2, 3, 5] as weight (weight)}
											<Button
												type="button"
												variant="outline"
												size="sm"
												onclick={() => setWeight(statement.id, weight)}>{weight}×</Button
											>
										{/each}
									</div>
								</div>
							{/each}
						</div>
					{:else if debouncedStatementSearch.current.trim()}
						<p class="text-sm text-muted-foreground">
							{m.conversation_admin_explore_statement_empty()}
						</p>
					{/if}
				</fieldset>
			</div>

			<div class="flex items-center justify-between gap-4 border-t pt-4">
				<p class="text-sm text-muted-foreground">
					{m.conversation_admin_explore_configuration_summary({
						sources: selectedSourceIds.length,
						statements: weightedStatements.length
					})}
				</p>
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
