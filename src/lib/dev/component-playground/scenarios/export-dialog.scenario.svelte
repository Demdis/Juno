<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'export-dialog',
		title: 'Statement export',
		group: 'Export',
		description: 'Table-row export dialog for a clustered statement snapshot.',
		states: [{ id: 'table', label: 'Statement table' }]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import {
		StatementResultExport,
		StatementResultExportSession,
		type StatementResultExportSource
	} from '$lib/components/export';
	import { Button } from '$lib/components/ui/button';
	import * as Table from '$lib/components/ui/table';
	import { publicReportFixture } from '../fixtures/public-report';

	let { state: scenarioState }: { state: string } = $props();
	const exporter = new StatementResultExportSession();
	const logoUrl = '/brand/logo/juno-logo.svg';

	function sourceFromRow(
		statement: (typeof publicReportFixture.statements)[number]
	): StatementResultExportSource {
		return {
			id: statement.statementId,
			statement: statement.text,
			filename: `statement-${statement.statementNumber}`,
			logoUrl,
			logoAlt: 'Juno',
			consensus: {
				label: 'Overall',
				votes: statement.overall
			},
			groups: statement.groups.map((group) => ({
				id: group.clusterId,
				label: group.label,
				votes: {
					agree: group.agree,
					disagree: group.disagree,
					skip: group.skip
				}
			}))
		};
	}

	async function exportRow(statement: (typeof publicReportFixture.statements)[number]) {
		await exporter.openWith(async () => {
			await new Promise((resolve) => setTimeout(resolve, 350));
			return sourceFromRow(statement);
		});
	}
</script>

<div class="h-full overflow-auto bg-background p-5" data-state={scenarioState}>
	<div class="mx-auto max-w-4xl overflow-hidden rounded-[22px] border bg-card">
		<div class="border-b px-5 py-4">
			<h2 class="text-lg font-semibold">Statements</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				Click export on a row. The dialog loads that statement, then you configure the PNG.
			</p>
		</div>
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="w-12">#</Table.Head>
					<Table.Head>Statement</Table.Head>
					<Table.Head class="w-28 text-right"></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each publicReportFixture.statements as statement (statement.statementId)}
					<Table.Row>
						<Table.Cell class="text-muted-foreground tabular-nums">
							{statement.statementNumber}
						</Table.Cell>
						<Table.Cell class="max-w-xl text-sm leading-6">{statement.text}</Table.Cell>
						<Table.Cell class="text-right">
							<Button variant="outline" size="sm" onclick={() => void exportRow(statement)}>
								Export
							</Button>
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</div>

<StatementResultExport session={exporter} />
