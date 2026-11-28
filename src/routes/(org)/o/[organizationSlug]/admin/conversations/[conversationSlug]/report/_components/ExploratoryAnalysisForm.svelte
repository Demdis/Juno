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
	import { tick, untrack } from 'svelte';
	import { goto, invalidateAll, pushState } from '$app/navigation';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import { workspaceHref } from './analysis-workspace';

	type SourceOption = { id: string; name: string; status: string };
	type ChannelOption = { channel: string; sourceIds: string[] };
	type Configuration = {
		sourceIds?: string[];
		channels?: string[];
		statementWeights?: { statementId: string; weight: number }[];
		cardAnswerFilters?: { flowCardId: string; values?: string[]; includeOther?: boolean }[];
	};

	let {
		sources,
		channels = [],
		statements,
		flowCards = [],
		initialConfiguration = {},
		initialOutputCardIds = [],
		message,
		onrestored,
		compact = false
	}: {
		sources: SourceOption[];
		channels?: ChannelOption[];
		statements: StatementOption[];
		flowCards?: FilterableFlowCard[];
		initialConfiguration?: Configuration;
		initialOutputCardIds?: string[];
		message?: string;
		onrestored?: () => void;
		compact?: boolean;
	} = $props();

	let sourceSearch = $state('');
	const debouncedSourceSearch = new Debounced(() => sourceSearch, 250);
	let selectedSourceIds = $state<string[]>(
		untrack(() => [...(initialConfiguration.sourceIds ?? [])])
	);

	let selectedChannels = $state<string[]>(
		untrack(() => [...(initialConfiguration.channels ?? [])])
	);

	let selectedOutputCardIds = $state<string[]>(untrack(() => [...initialOutputCardIds]));

	let restoring = $state(false);

	// Shallow edits keep the current controls/focus. History restoration instead reloads
	// the address-bar target: Kit's shallow entry can retain a different loaded page URL.
	function preserveDraft(form: HTMLFormElement) {
		let disposed = false;
		let restoration = 0;
		const pathname = location.pathname;
		async function restore() {
			const target = new URL(location.href);
			if (target.pathname !== pathname) return;
			const version = ++restoration;
			restoring = true;
			await tick();
			if (disposed || version !== restoration || location.href !== target.href) return;
			try {
				// Replace this entry, never append one. Navigation clears stale action data;
				// the owning pages reset controls after this validated restoration.
				// The target already includes SvelteKit's resolved base path.
				// eslint-disable-next-line svelte/no-navigation-without-resolve
				await goto(target, {
					replaceState: true,
					invalidateAll: true,
					noScroll: true,
					state: page.state
				});
				if (!disposed && version === restoration && location.href === target.href) {
					onrestored?.();
					restoring = false;
				}
			} catch {
				// Fail closed: stale controls cannot submit after a failed restoration.
				// Another history navigation can retry through the same normal boundary.
			}
		}
		function guardSubmission(event: SubmitEvent) {
			if (restoring) {
				event.preventDefault();
				event.stopImmediatePropagation();
			}
		}
		form.addEventListener('submit', guardSubmission, true);
		window.addEventListener('popstate', restore);
		async function update() {
			await tick();
			if (disposed || restoring || !form.checkValidity()) return;
			const formData = new FormData(form);
			const currentUrl = new URL(location.href);
			const outputChanged =
				JSON.stringify(currentUrl.searchParams.getAll('outputCardId')) !==
				JSON.stringify(formData.getAll('outputCardId').map(String));
			const href = workspaceHref(currentUrl.pathname, formData);
			// The current pathname already includes SvelteKit's resolved base path.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			if (href !== currentUrl.pathname + currentUrl.search) pushState(href, page.state);
			// Presentation reads can refresh without scheduling any clustering work.
			if (outputChanged) await invalidateAll();
		}
		const observer = new MutationObserver(() => void update());
		observer.observe(form, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['value']
		});
		form.addEventListener('change', update);
		form.addEventListener('input', update);
		return {
			destroy() {
				disposed = true;
				window.removeEventListener('popstate', restore);
				observer.disconnect();
				form.removeEventListener('change', update);
				form.removeEventListener('input', update);
				form.removeEventListener('submit', guardSubmission, true);
			}
		};
	}

	const filteredSources = $derived([
		...sources.filter((source) => selectedSourceIds.includes(source.id)),
		...sources
			.filter((source) => {
				const query = debouncedSourceSearch.current.trim().toLocaleLowerCase();
				return (
					!selectedSourceIds.includes(source.id) &&
					query &&
					source.name.toLocaleLowerCase().includes(query)
				);
			})
			.slice(0, 12)
	]);

	const sourceNames = $derived(new Map(sources.map((source) => [source.id, source.name])));
	// With sources selected, only channels recorded under them can match, so offer those (and keep
	// anything already selected visible so it can be cleared).
	const visibleChannels = $derived(
		channels.filter(
			(option) =>
				selectedSourceIds.length === 0 ||
				selectedChannels.includes(option.channel) ||
				option.sourceIds.some((id) => selectedSourceIds.includes(id))
		)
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
		<form
			method="POST"
			action="?/run"
			class="space-y-5"
			inert={restoring}
			use:preserveDraft
			use:enhance
		>
			{#if message}
				<p
					class="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
					role="alert"
				>
					{message}
				</p>
			{/if}

			{#each selectedSourceIds as sourceId (sourceId)}
				<input type="hidden" name="sourceId" value={sourceId} />
			{/each}
			{#each selectedChannels as channel (channel)}
				<input type="hidden" name="channel" value={channel} />
			{/each}
			<div class="grid gap-5 lg:grid-cols-2">
				<fieldset class="space-y-3">
					<div>
						<legend class="font-medium">{m.conversation_admin_explore_participants_title()}</legend>
						<p class="text-sm text-muted-foreground">
							{#if selectedSourceIds.length === 0}
								{m.conversation_analysis_workspace_whole_dataset()}
							{:else}
								{m.conversation_admin_explore_participants_hint({
									count: selectedSourceIds.length
								})}
							{/if}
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
									<input type="checkbox" value={source.id} bind:group={selectedSourceIds} />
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
						<legend class="font-medium">{m.conversation_admin_explore_channels_title()}</legend>
						<p class="text-sm text-muted-foreground">
							{selectedChannels.length === 0
								? m.conversation_admin_explore_channels_hint()
								: selectedSourceIds.length === 0
									? m.conversation_admin_explore_channels_selected_hint({
											count: selectedChannels.length
										})
									: m.conversation_admin_explore_channels_selected_with_sources_hint({
											count: selectedChannels.length
										})}
						</p>
					</div>
					{#if visibleChannels.length > 0}
						<div class="grid max-h-48 gap-2 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
							{#each visibleChannels as option (option.channel)}
								{@const optionSources = option.sourceIds
									.map((id) => sourceNames.get(id))
									.filter((name) => name !== undefined)}
								<label
									class="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5 hover:bg-muted"
								>
									<input type="checkbox" value={option.channel} bind:group={selectedChannels} />
									<span class="min-w-0">
										<span class="block truncate">{option.channel}</span>
										{#if optionSources.length > 0}
											<span class="block truncate text-xs text-muted-foreground"
												>{optionSources.join(', ')}</span
											>
										{/if}
									</span>
								</label>
							{/each}
						</div>
					{:else}
						<p
							class="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground"
						>
							{channels.length === 0
								? m.conversation_admin_explore_channels_empty()
								: m.conversation_admin_explore_channels_none_for_sources()}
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

				<fieldset class="space-y-3 lg:col-start-2 lg:row-span-3 lg:row-start-1">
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

			<fieldset class="space-y-2">
				<!-- Full width: a shrink-wrapped legend wraps over its hint in feedback screenshots. -->
				<legend class="w-full font-medium"
					>{m.conversation_analysis_workspace_output_title()}</legend
				>
				<p class="text-sm text-muted-foreground">
					{m.conversation_analysis_workspace_output_hint()}
				</p>
				{#each flowCards as card (card.id)}
					<label class="flex items-center gap-2 text-sm">
						<input
							type="checkbox"
							name="outputCardId"
							value={card.id}
							bind:group={selectedOutputCardIds}
						/>
						#{card.number}
						{card.title}
					</label>
				{/each}
			</fieldset>

			<div class="flex items-center justify-end gap-4 border-t pt-4">
				<Button type="submit" disabled={restoring}>
					<FlaskConicalIcon class="size-4" />
					{compact
						? m.conversation_admin_explore_rerun_action()
						: m.conversation_admin_explore_run_action()}
				</Button>
			</div>
		</form>
	</Card.Content>
</Card.Root>
