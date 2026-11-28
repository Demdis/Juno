<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('butterfly');
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import Butterfly from '$lib/components/butterfly.svelte';
	import PreviewSection from '../preview-section.svelte';

	let { state }: { state: string } = $props();
	const motion = $derived(
		state === 'flapping' ? 'flutter' : state === 'perched' ? 'perched' : 'still'
	);
</script>

<div class="stage">
	<PreviewSection id="butterfly" center>
		<Butterfly size={state === 'ui-scale' ? 112 : 250} {motion} />
	</PreviewSection>
	<a href={resolve('/__dev/components/butterfly')}>Open flight lab →</a>
</div>

<style>
	.stage {
		position: relative;
		display: grid;
		height: 100%;
		width: 100%;
		place-items: center;
		background: transparent;
	}

	a {
		position: absolute;
		bottom: 2.5rem;
		border-bottom: 1px solid currentColor;
		color: var(--muted-foreground);
		font-size: 0.8rem;
		font-weight: 600;
	}
</style>
