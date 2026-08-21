<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'report-statements-table',
		title: 'Report statements table',
		group: 'Public report',
		description: 'Complete statement list with aggregate and per-group voting.',
		states: [{ id: 'default', label: 'Default' }]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import ReportStatementsTable from '$lib/components/public-report/report-statements-table.svelte';
	import { publicReportFixture } from '../fixtures/public-report';

	let { state }: { state: string } = $props();
</script>

<div class="h-full overflow-auto bg-background p-5" data-state={state}>
	<div
		class="mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-border bg-card shadow-sm"
	>
		<ReportStatementsTable statements={publicReportFixture.statements} />
	</div>
</div>
