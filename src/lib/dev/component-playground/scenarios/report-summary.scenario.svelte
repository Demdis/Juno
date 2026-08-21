<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'report-summary',
		title: 'Report summary',
		group: 'Public report',
		description: 'Discussion title and published report statistics.',
		states: [{ id: 'default', label: 'Default' }]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import ReportSummary from '$lib/components/public-report/report-summary.svelte';
	import { publicReportFixture } from '../fixtures/public-report';

	let { state }: { state: string } = $props();
</script>

<div class="h-full overflow-auto bg-background p-5" data-state={state}>
	<div
		class="mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-border bg-card shadow-sm"
	>
		<ReportSummary
			title="What are the biggest challenges you face in your work with the public?"
			description="A public snapshot of where participants differ and what they share."
			report={publicReportFixture}
		/>
	</div>
</div>
