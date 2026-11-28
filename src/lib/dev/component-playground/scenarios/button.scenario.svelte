<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('button');
</script>

<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import PreviewSection from '../preview-section.svelte';

	let { state }: { state: string } = $props();
</script>

<div class="flex h-full items-center justify-center">
	<PreviewSection id="button" center>
		{#if state === 'secondary'}
			<Button variant="secondary">Secondary action</Button>
		{:else if state === 'destructive'}
			<Button variant="destructive">Delete item</Button>
		{:else if state === 'disabled'}
			<Button disabled>Unavailable</Button>
		{:else}
			<Button>Continue</Button>
		{/if}
	</PreviewSection>
</div>
