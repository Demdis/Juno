<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ExportBackground } from './export-options';

	/**
	 * Frame around an export preview. A checkerboard shows where a transparent export has no
	 * background; the frame itself is never captured.
	 */
	let {
		background,
		label,
		caption,
		children
	}: {
		background: ExportBackground;
		label: string;
		caption?: string;
		children: Snippet;
	} = $props();
</script>

<figure data-slot="export-preview" class="grid min-w-0 gap-2">
	<figcaption class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
		<span class="text-xs font-semibold text-muted-foreground">{label}</span>
		{#if caption}
			<span class="text-xs text-muted-foreground">{caption}</span>
		{/if}
	</figcaption>
	<div
		class={[
			'min-w-0 overflow-hidden rounded-xl border p-3',
			background === 'transparent'
				? 'bg-[conic-gradient(#e5e5e5_25%,#fff_0_50%,#e5e5e5_0_75%,#fff_0)] bg-[length:16px_16px]'
				: 'bg-muted/40'
		]}
	>
		{@render children()}
	</div>
</figure>
