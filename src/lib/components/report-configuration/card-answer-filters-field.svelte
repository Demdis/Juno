<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import {
		CARD_ANSWER_FIELD_PREFIX,
		CARD_ANSWER_OTHER_FIELD_PREFIX,
		type FilterableFlowCard
	} from '$lib/conversation-flow/card-answer-filter';
	import { flowCardKindLabel } from '$lib/conversation-flow/format-answer';
	import * as m from '$lib/paraglide/messages';
	import ListFilterIcon from '@lucide/svelte/icons/list-filter';
	import XIcon from '@lucide/svelte/icons/x';
	import { untrack } from 'svelte';

	let {
		flowCards,
		initialFilters = [],
		disabled = false,
		idPrefix = 'card-answer'
	}: {
		flowCards: FilterableFlowCard[];
		initialFilters?: { flowCardId: string; values?: string[]; includeOther?: boolean }[];
		disabled?: boolean;
		idPrefix?: string;
	} = $props();

	let conditions = $state<{ flowCardId: string; values: string[]; includeOther: boolean }[]>(
		untrack(() =>
			initialFilters.map(({ flowCardId, values, includeOther }) => ({
				flowCardId,
				values: [...(values ?? [])],
				includeOther: Boolean(includeOther)
			}))
		)
	);

	const cardsById = $derived(new Map(flowCards.map((card) => [card.id, card])));
	const availableCards = $derived(
		flowCards.filter((card) => !conditions.some(({ flowCardId }) => flowCardId === card.id))
	);
	const valueLabel = (value: { value: string; label: string | null }) =>
		value.label ??
		(value.value === 'agree'
			? m.conversation_action_agree()
			: value.value === 'disagree'
				? m.conversation_action_disagree()
				: value.value === 'skip'
					? m.conversation_action_skip()
					: value.value);
	const cardTitle = (card: FilterableFlowCard) => card.title || flowCardKindLabel(card.kind);

	function addCondition(flowCardId: string) {
		conditions.push({ flowCardId, values: [], includeOther: false });
	}

	function toggleValue(flowCardId: string, value: string, checked: boolean) {
		const condition = conditions.find((entry) => entry.flowCardId === flowCardId);
		if (!condition) return;
		condition.values = checked
			? [...new Set([...condition.values, value])]
			: condition.values.filter((entry) => entry !== value);
	}

	function setIncludeOther(flowCardId: string, checked: boolean) {
		const condition = conditions.find((entry) => entry.flowCardId === flowCardId);
		if (condition) condition.includeOther = checked;
	}

	function removeCondition(flowCardId: string) {
		conditions = conditions.filter((condition) => condition.flowCardId !== flowCardId);
	}
</script>

<div class="grid gap-3">
	{#if conditions.length > 0}
		<ul class="grid gap-3">
			{#each conditions as condition, index (condition.flowCardId)}
				{@const card = cardsById.get(condition.flowCardId)}
				<li class="rounded-md border p-3">
					{#if index > 0}
						<p
							class="-mt-1 mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
						>
							{m.conversation_admin_report_config_and()}
						</p>
					{/if}
					<fieldset class="grid gap-2" {disabled}>
						<div class="flex items-start justify-between gap-2">
							<legend class="text-sm font-medium">
								{#if card}
									<span class="text-muted-foreground tabular-nums"
										>{m.conversation_admin_report_config_card_number({ number: card.number })}</span
									>
									{cardTitle(card)}
								{:else}
									{m.conversation_admin_report_config_card_unavailable()}
								{/if}
							</legend>
							<div class="flex shrink-0 items-center gap-1">
								{#if card}
									<Badge variant="outline">{flowCardKindLabel(card.kind)}</Badge>
									{#if card.status === 'archived'}
										<Badge variant="secondary"
											>{m.conversation_admin_report_config_card_archived()}</Badge
										>
									{/if}
								{/if}
								<Button
									type="button"
									variant="ghost"
									size="icon"
									class="size-7"
									onclick={() => removeCondition(condition.flowCardId)}
									aria-label={m.conversation_admin_report_config_remove_condition()}
								>
									<XIcon class="size-4" />
								</Button>
							</div>
						</div>
						{#if card}
							<p class="text-xs text-muted-foreground">
								{card.kind === 'multiple-select'
									? m.conversation_admin_report_config_include_selected_any()
									: m.conversation_admin_report_config_include_answered_any()}
							</p>
							<div class="flex flex-wrap gap-2">
								{#each card.values as value (value.value)}
									<label
										class="flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5 hover:bg-muted"
									>
										<input
											type="checkbox"
											class="size-4 accent-primary"
											name={`${CARD_ANSWER_FIELD_PREFIX}${card.id}`}
											value={value.value}
											checked={condition.values.includes(value.value)}
											onchange={(event) =>
												toggleValue(condition.flowCardId, value.value, event.currentTarget.checked)}
										/>
										{valueLabel(value)}
									</label>
								{/each}
								{#if card.allowsOther}
									<label
										class="flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-2.5 py-1.5 text-sm transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5 hover:bg-muted"
									>
										<input
											type="checkbox"
											class="size-4 accent-primary"
											name={`${CARD_ANSWER_OTHER_FIELD_PREFIX}${card.id}`}
											checked={condition.includeOther}
											onchange={(event) =>
												setIncludeOther(condition.flowCardId, event.currentTarget.checked)}
										/>
										{m.conversation_admin_report_config_other_any_text({
											label: card.otherLabel ?? m.conversation_admin_report_config_other()
										})}
									</label>
								{/if}
							</div>
							{#if condition.values.length === 0 && !condition.includeOther}
								<p id={`${idPrefix}-${card.id}-hint`} class="text-xs text-muted-foreground">
									{m.conversation_admin_report_config_empty_condition_hint()}
								</p>
							{/if}
						{/if}
					</fieldset>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
			{flowCards.length > 0
				? m.conversation_admin_report_config_no_conditions()
				: m.conversation_admin_report_config_no_filterable_cards()}
		</p>
	{/if}

	{#if flowCards.length > 0}
		<div>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="outline"
							size="sm"
							disabled={disabled || availableCards.length === 0}
						>
							<ListFilterIcon
								data-icon="inline-start"
							/>{m.conversation_admin_report_config_add_condition()}
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" class="max-h-80 w-80 overflow-y-auto">
					<!-- Added cards stay listed (disabled) so the selected item is never removed while the
					     menu is closing, which would leave the page pointer lock behind. -->
					{#each flowCards as card (card.id)}
						<DropdownMenu.Item
							disabled={!availableCards.includes(card)}
							onSelect={() => addCondition(card.id)}
						>
							<span class="w-8 shrink-0 text-muted-foreground tabular-nums">#{card.number}</span>
							<span class="min-w-0 flex-1 truncate">{cardTitle(card)}</span>
							{#if card.status === 'archived'}
								<Badge variant="secondary"
									>{m.conversation_admin_report_config_card_archived()}</Badge
								>
							{/if}
						</DropdownMenu.Item>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>
	{/if}
</div>
