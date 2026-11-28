<script lang="ts">
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	let {
		id,
		center = false,
		children
	}: { id: string; center?: boolean; children: Snippet } = $props();
	const selected = $derived(page.url.searchParams.get('section') === id);
</script>

<div class:center data-preview-section={id} data-preview-selected={selected ? '' : undefined}>
	{@render children()}
</div>

<style>
	div {
		display: contents;
	}
	div[data-preview-selected] {
		display: block;
		width: 100%;
		height: 100%;
		min-width: 0;
		overflow: auto;
		container-type: inline-size;
	}
	div.center[data-preview-selected] {
		display: flex;
		align-items: center;
		justify-content: center;
	}
</style>
