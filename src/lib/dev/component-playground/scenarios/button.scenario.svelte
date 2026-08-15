<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'button',
		title: 'Button',
		group: 'Primitives',
		description: 'Button variants and interaction states.',
		states: [
			{ id: 'default', label: 'Default' },
			{ id: 'secondary', label: 'Secondary' },
			{ id: 'destructive', label: 'Destructive' },
			{ id: 'disabled', label: 'Disabled' }
		]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import { Button } from '$lib/components/ui/button';

	let { state }: { state: string } = $props();
</script>

<div class="flex h-full items-center justify-center">
	{#if state === 'secondary'}
		<Button variant="secondary">Secondary action</Button>
	{:else if state === 'destructive'}
		<Button variant="destructive">Delete item</Button>
	{:else if state === 'disabled'}
		<Button disabled>Unavailable</Button>
	{:else}
		<Button>Continue</Button>
	{/if}
</div>
