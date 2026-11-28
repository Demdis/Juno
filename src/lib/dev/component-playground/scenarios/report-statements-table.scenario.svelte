<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('report-statements-table');
</script>

<script lang="ts">
	import ReportStatementsTable from '$lib/components/public-report/report-statements-table.svelte';
	import { publicReportFixture } from '../fixtures/public-report';
	import PreviewSection from '../preview-section.svelte';

	let { state }: { state: string } = $props();
</script>

<PreviewSection id="table">
	<div class="h-full overflow-auto bg-background p-5" data-state={state}>
		<div
			class="mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-border bg-card shadow-sm"
		>
			<ReportStatementsTable statements={publicReportFixture.statements} />
		</div>
	</div>
</PreviewSection>
