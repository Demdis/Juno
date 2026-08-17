<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'website-footer',
		title: 'Website footer',
		group: 'Site chrome',
		description:
			'Generic footer directions with hill-only artwork; voting semantics remain color-neutral.',
		states: [
			{ id: 'meadow', label: 'Meadow photograph', description: 'A rich photographic hill band.' },
			{
				id: 'mist',
				label: 'Mist photograph',
				description: 'A softer, low-saturation hill treatment.'
			},
			{ id: 'contour', label: 'Contour hills', description: 'An image-free graphic fallback.' }
		]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import WebsiteFooter from '$lib/components/website-footer.svelte';

	let { state }: { state: string } = $props();
</script>

<div class="flex h-full w-full items-end bg-background p-4 sm:p-8">
	<WebsiteFooter variant={state === 'mist' || state === 'contour' ? state : 'meadow'} />
</div>
