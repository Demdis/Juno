<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { AspectDefinition, ScenarioRenderer } from './types';

	let {
		renderer: Renderer,
		state: scenarioState,
		aspect,
		capture = false,
		section = null
	}: {
		renderer: ScenarioRenderer;
		state: string;
		aspect: AspectDefinition;
		capture?: boolean;
		section?: string | null;
	} = $props();

	let canvas: HTMLElement;
	let ready = $state(false);

	onMount(() => {
		let cancelled = false;
		void (async () => {
			await tick();
			await document.fonts?.ready;
			const images = Array.from(canvas.querySelectorAll('img'));
			await Promise.all(
				images.map((image) =>
					image.complete
						? image.decode?.().catch(() => undefined)
						: new Promise<void>((resolve) => {
								image.addEventListener('load', () => resolve(), { once: true });
								image.addEventListener('error', () => resolve(), { once: true });
							})
				)
			);
			await new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
			);
			if (!cancelled) ready = true;
		})();
		return () => {
			cancelled = true;
		};
	});
</script>

<section
	bind:this={canvas}
	class:capturing={capture}
	class:section-mode={Boolean(section)}
	class="box-border bg-background p-6 text-foreground"
	style:width={`${aspect.width}px`}
	style:height={`${aspect.height}px`}
	data-dev-scenario-canvas
	data-dev-scenario-ready={ready ? 'true' : 'false'}
	aria-label="Component preview"
>
	<Renderer state={scenarioState} />
</section>

<style>
	.section-mode :global(:has([data-preview-selected])) {
		display: contents !important;
	}
	.section-mode:has(:global([data-preview-selected]))
		:global(
			*:not([data-preview-selected]):not([data-preview-selected] *):not(
					:has([data-preview-selected])
				)
		) {
		display: none !important;
	}
	.section-mode {
		padding: 0;
	}
	.capturing :global(*) {
		animation: none !important;
		caret-color: transparent !important;
		scroll-behavior: auto !important;
		transition: none !important;
	}
</style>
