<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as m from '$lib/paraglide/messages';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { matchesStatementSearch, type StatementOption } from './statement-search';

	let {
		statements,
		addedIds,
		weights = [2, 3, 5],
		defaultWeight = 2,
		onAdd,
		disabled = false
	}: {
		statements: StatementOption[];
		/** Statements that already carry a weight; shown as added and not selectable. */
		addedIds: readonly string[];
		weights?: readonly number[];
		defaultWeight?: number;
		onAdd: (statementIds: string[], weight: number) => void;
		disabled?: boolean;
	} = $props();

	let open = $state(false);
	let search = $state('');
	let selectedIds = $state<string[]>([]);
	let weight = $state(2);

	const added = $derived(new Set(addedIds));
	const visibleStatements = $derived(
		statements.filter((statement) => matchesStatementSearch(statement, search))
	);
	const selectableVisibleIds = $derived(
		visibleStatements.filter(({ id }) => !added.has(id)).map(({ id }) => id)
	);
	const allVisibleSelected = $derived(
		selectableVisibleIds.length > 0 && selectableVisibleIds.every((id) => selectedIds.includes(id))
	);

	function handleOpenChange(next: boolean) {
		if (next) {
			search = '';
			selectedIds = [];
			weight = defaultWeight;
		}
	}

	// Explicit toggling instead of `bind:group`: a bound group only sees the checkboxes currently
	// rendered, so selections hidden by the search filter would be dropped on the next change.
	function toggleStatement(id: string, checked: boolean) {
		selectedIds = checked
			? [...new Set([...selectedIds, id])]
			: selectedIds.filter((selectedId) => selectedId !== id);
	}

	function toggleVisible() {
		selectedIds = allVisibleSelected
			? selectedIds.filter((id) => !selectableVisibleIds.includes(id))
			: [...new Set([...selectedIds, ...selectableVisibleIds])];
	}

	function confirm() {
		if (selectedIds.length === 0) return;
		onAdd(
			statements.filter(({ id }) => selectedIds.includes(id)).map(({ id }) => id),
			weight
		);
		open = false;
	}
</script>

<Dialog.Root bind:open onOpenChange={handleOpenChange}>
	<Dialog.Trigger>
		{#snippet child({ props })}
			<Button {...props} type="button" variant="outline" size="sm" {disabled}>
				<PlusIcon data-icon="inline-start" />{m.conversation_admin_report_config_add_statements()}
			</Button>
		{/snippet}
	</Dialog.Trigger>
	<Dialog.Content class="flex max-h-[min(44rem,calc(100svh-2rem))] flex-col sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>{m.conversation_admin_report_config_picker_title()}</Dialog.Title>
			<Dialog.Description>
				{m.conversation_admin_report_config_picker_description()}
			</Dialog.Description>
		</Dialog.Header>

		<div class="grid gap-2">
			<Label for="statement-picker-search" class="sr-only"
				>{m.conversation_admin_report_config_search_label()}</Label
			>
			<Input
				id="statement-picker-search"
				type="search"
				bind:value={search}
				placeholder={m.conversation_admin_report_config_search_placeholder()}
				autocomplete="off"
			/>
			<div class="flex items-center justify-between gap-3 text-sm text-muted-foreground">
				<span aria-live="polite">
					{m.conversation_admin_report_config_picker_status({
						shown: visibleStatements.length,
						total: statements.length,
						selected: selectedIds.length
					})}
				</span>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={selectableVisibleIds.length === 0}
					onclick={toggleVisible}
				>
					{allVisibleSelected
						? m.conversation_admin_report_config_clear_shown()
						: m.conversation_admin_report_config_select_shown()}
				</Button>
			</div>
		</div>

		<div
			class="min-h-0 flex-1 divide-y overflow-y-auto rounded-md border"
			role="group"
			aria-label={m.conversation_admin_report_config_statements_group()}
		>
			{#each visibleStatements as statement (statement.id)}
				{@const isAdded = added.has(statement.id)}
				<label
					class="flex items-start gap-3 px-3 py-2.5 text-sm has-[:checked]:bg-primary/5 has-[:disabled]:cursor-default has-[:disabled]:opacity-70"
					class:cursor-pointer={!isAdded}
				>
					<input
						type="checkbox"
						class="mt-0.5 size-4 shrink-0 accent-primary"
						value={statement.id}
						checked={selectedIds.includes(statement.id)}
						onchange={(event) => toggleStatement(statement.id, event.currentTarget.checked)}
						disabled={isAdded}
					/>
					<span class="w-10 shrink-0 text-muted-foreground tabular-nums">#{statement.number}</span>
					<span class="min-w-0 flex-1">{statement.body}</span>
					{#if isAdded}
						<Badge variant="secondary" class="shrink-0"
							>{m.conversation_admin_report_config_added()}</Badge
						>
					{/if}
				</label>
			{:else}
				<p class="p-6 text-center text-sm text-muted-foreground">
					{m.conversation_admin_report_config_no_matches()}
				</p>
			{/each}
		</div>

		<Dialog.Footer class="items-center gap-3 sm:justify-between">
			<div
				class="flex items-center gap-2 text-sm"
				role="group"
				aria-label={m.conversation_admin_report_config_weight_group()}
			>
				<span class="text-muted-foreground">{m.conversation_admin_report_config_weight()}</span>
				{#each weights as option (option)}
					<Button
						type="button"
						size="sm"
						variant={weight === option ? 'default' : 'outline'}
						aria-pressed={weight === option}
						onclick={() => (weight = option)}>{option}×</Button
					>
				{/each}
			</div>
			<Button type="button" disabled={selectedIds.length === 0} onclick={confirm}>
				{m.conversation_admin_report_config_add_selected({ count: selectedIds.length })}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
