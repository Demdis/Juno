<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('public-report');
</script>

<script lang="ts">
	import PublicReport from '$lib/components/public-report/public-report.svelte';
	import { publicReportFixture } from '../fixtures/public-report';
	import PreviewSection from '../preview-section.svelte';

	let { state }: { state: string } = $props();
</script>

<PreviewSection id="report">
	<div class="h-full overflow-auto bg-background p-5" data-state={state}>
		<PublicReport
			title="What are the biggest challenges you face in your work with the public?"
			headerMarkdown="A public snapshot of where participants differ and what they share."
			report={publicReportFixture}
		/>
	</div>
</PreviewSection>
