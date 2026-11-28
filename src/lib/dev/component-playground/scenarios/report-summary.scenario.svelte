<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('report-summary');
</script>

<script lang="ts">
	import ReportSummary from '$lib/components/public-report/report-summary.svelte';
	import { publicReportFixture } from '../fixtures/public-report';
	import PreviewSection from '../preview-section.svelte';

	let { state }: { state: string } = $props();
	const report = $derived(
		state === 'closed'
			? {
					...publicReportFixture,
					summary: {
						...publicReportFixture.summary,
						closedAt: '2026-08-21T12:00:00.000Z'
					}
				}
			: publicReportFixture
	);
</script>

<PreviewSection id="summary">
	<div class="h-full overflow-auto bg-background p-5" data-state={state}>
		<div
			class="mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-border bg-card shadow-sm"
		>
			<ReportSummary
				title="What are the biggest challenges you face in your work with the public?"
				headerMarkdown="A public snapshot of where participants differ and what they share."
				{report}
			/>
		</div>
	</div>
</PreviewSection>
