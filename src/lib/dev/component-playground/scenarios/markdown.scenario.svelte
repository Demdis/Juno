<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('markdown');

	const example = [
		'# Public conversation',
		'',
		'Use **Markdown** to structure explanatory content and [include links](https://example.com).',
		'',
		'- Clear headings',
		'- Lists and quotes',
		'- Tables',
		'',
		'> Participants see the formatted result.',
		'',
		'| Stage | Status |',
		'| --- | --- |',
		'| Draft | Ready |'
	].join('\n');
</script>

<script lang="ts">
	import { MarkdownEditor, MarkdownRenderer } from '$lib/components/markdown';
	import PreviewSection from '../preview-section.svelte';

	let { state: selectedState }: { state: string } = $props();
	let markdown = $state(example);
</script>

<PreviewSection id="markdown">
	<div class="h-full overflow-auto p-8">
		<div class="mx-auto max-w-3xl rounded-xl border bg-background p-6 shadow-sm">
			{#if selectedState === 'renderer'}
				<MarkdownRenderer {markdown} />
			{:else}
				<MarkdownEditor bind:value={markdown} disabled={selectedState === 'disabled'} />
			{/if}
		</div>
	</div>
</PreviewSection>
