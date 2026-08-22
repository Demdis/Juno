<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'report-ai-summary',
		title: 'Report AI summary',
		group: 'Public report',
		description: 'Moderator AI summary button, generating animation, and label transition.',
		states: [
			{ id: 'idle', label: 'Idle' },
			{ id: 'generating', label: 'Generating' },
			{ id: 'error', label: 'Error' }
		]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import ReportAiSummary from '$lib/components/public-report/report-ai-summary.svelte';

	let { state: scenarioState }: { state: string } = $props();
	let cycling = $state(false);

	$effect(() => {
		if (scenarioState !== 'generating') {
			cycling = false;
			return;
		}
		cycling = false;
		const timer = setInterval(() => {
			cycling = !cycling;
		}, 2000);
		return () => clearInterval(timer);
	});
</script>

<div class="flex h-full flex-col items-center justify-center gap-8 bg-background p-10">
	{#if scenarioState === 'generating'}
		<figure class="flex flex-col items-center gap-2">
			<figcaption class="text-xs text-muted-foreground">Transition</figcaption>
			<ReportAiSummary preview={cycling ? 'waiting' : 'idle'} />
		</figure>
		<figure class="flex flex-col items-center gap-2">
			<figcaption class="text-xs text-muted-foreground">Start</figcaption>
			<ReportAiSummary preview="waiting" loaderMode="start" />
		</figure>
		<figure class="flex flex-col items-center gap-2">
			<figcaption class="text-xs text-muted-foreground">Waiting</figcaption>
			<ReportAiSummary preview="waiting" />
		</figure>
		<figure class="flex flex-col items-center gap-2">
			<figcaption class="text-xs text-muted-foreground">End</figcaption>
			<ReportAiSummary preview="waiting" loaderMode="end" />
		</figure>
		<figure class="flex flex-col items-center gap-2">
			<figcaption class="text-xs text-muted-foreground">Generating</figcaption>
			<ReportAiSummary preview="generating" />
		</figure>
	{:else}
		<ReportAiSummary preview={scenarioState === 'error' ? 'error' : 'idle'} />
	{/if}
</div>
