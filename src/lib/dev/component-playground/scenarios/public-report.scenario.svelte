<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'public-report',
		title: 'Public report',
		group: 'Public report',
		description: 'The complete one-page public conversation report.',
		states: [{ id: 'complete', label: 'Complete report' }]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import PublicReport from '$lib/components/public-report/public-report.svelte';
	import { publicReportFixture } from '../fixtures/public-report';

	let { state }: { state: string } = $props();
</script>

<div class="h-full overflow-auto bg-background p-5" data-state={state}>
	<PublicReport
		title="What are the biggest challenges you face in your work with the public?"
		headerMarkdown="A public snapshot of where participants differ and what they share."
		report={publicReportFixture}
	/>
</div>
