<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'butterfly',
		title: 'Butterfly mascot',
		group: 'Brand',
		description: 'The selected four-segment Juno butterfly silhouette.',
		states: [
			{ id: 'still', label: 'Still', description: 'The final wing silhouette without motion.' },
			{ id: 'flapping', label: 'Flapping', description: 'Fast continuous flight cadence.' },
			{
				id: 'perched',
				label: 'Perched',
				description: 'Mostly still with an occasional double-flap.'
			},
			{
				id: 'ui-scale',
				label: 'UI scale',
				description: 'The selected butterfly at interface scale.'
			}
		]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import Butterfly from '$lib/components/butterfly.svelte';

	let { state }: { state: string } = $props();
	const motion = $derived(
		state === 'flapping' ? 'flutter' : state === 'perched' ? 'perched' : 'still'
	);
</script>

<div class="stage">
	<Butterfly size={state === 'ui-scale' ? 112 : 250} {motion} />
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
