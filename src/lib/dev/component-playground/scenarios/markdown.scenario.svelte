<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'markdown',
		title: 'Markdown',
		group: 'Forms',
		description: 'Formatted Markdown rendering and rich Markdown editing states.',
		states: [
			{ id: 'editor', label: 'Editor' },
			{ id: 'renderer', label: 'Renderer' },
			{ id: 'disabled', label: 'Disabled editor' }
		]
	} satisfies ScenarioDefinition;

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

	let { state: selectedState }: { state: string } = $props();
	let markdown = $state(example);
</script>

<div class="h-full overflow-auto p-8">
	<div class="mx-auto max-w-3xl rounded-xl border bg-background p-6 shadow-sm">
		{#if selectedState === 'renderer'}
			<MarkdownRenderer {markdown} />
		{:else}
			<MarkdownEditor bind:value={markdown} disabled={selectedState === 'disabled'} />
		{/if}
	</div>
</div>
