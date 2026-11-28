<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as m from '$lib/paraglide/messages';
	import XIcon from '@lucide/svelte/icons/x';
	import { untrack } from 'svelte';
	import StatementPickerDialog from './statement-picker-dialog.svelte';
	import type { StatementOption } from './statement-search';

	let {
		statements,
		initialWeights = [],
		disabled = false,
		idPrefix = 'statement-weight'
	}: {
		statements: StatementOption[];
		initialWeights?: { statementId: string; weight: number }[];
		disabled?: boolean;
		idPrefix?: string;
	} = $props();

	/** Weighted statements in the order they were added; inputs submit `weight:<statementId>`. */
	let entries = $state<{ statementId: string; weight: number | undefined }[]>(
		untrack(() => initialWeights.map(({ statementId, weight }) => ({ statementId, weight })))
	);

	const statementsById = $derived(
		new Map(statements.map((statement) => [statement.id, statement]))
	);
	const addedIds = $derived(entries.map(({ statementId }) => statementId));

	function add(statementIds: string[], weight: number) {
		const existing = new Set(addedIds);
		entries.push(
			...statementIds
				.filter((id) => !existing.has(id))
				.map((statementId) => ({ statementId, weight }))
		);
	}

	function remove(statementId: string) {
		entries = entries.filter((entry) => entry.statementId !== statementId);
	}
</script>

<div class="grid gap-2">
	{#if entries.length > 0}
		<ul class="grid gap-2">
			{#each entries as entry (entry.statementId)}
				{@const statement = statementsById.get(entry.statementId)}
				<li class="grid grid-cols-[1fr_5.5rem_auto] items-center gap-2 rounded-md border p-2">
					<Label for={`${idPrefix}-${entry.statementId}`} class="line-clamp-2 font-normal">
						<span class="text-muted-foreground tabular-nums">#{statement?.number ?? '?'}</span>
						{statement?.body ?? m.conversation_admin_report_config_statement_unavailable()}
					</Label>
					<Input
						id={`${idPrefix}-${entry.statementId}`}
						name={`weight:${entry.statementId}`}
						type="number"
						min="0.01"
						max="10"
						step="0.01"
						bind:value={entry.weight}
						{disabled}
						aria-label={m.conversation_admin_report_config_weight_input_label({
							number: statement?.number ?? '?'
						})}
					/>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						{disabled}
						onclick={() => remove(entry.statementId)}
						aria-label={m.conversation_admin_report_config_weight_remove_label({
							number: statement?.number ?? '?'
						})}
					>
						<XIcon class="size-4" />
					</Button>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
			{m.conversation_admin_report_config_default_weights()}
		</p>
	{/if}
	<div>
		<StatementPickerDialog {statements} {addedIds} onAdd={add} {disabled} />
	</div>
</div>
