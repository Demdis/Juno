<script lang="ts">
	import { onMount } from 'svelte';

	let visible = $state(false);
	let top = $state(0);
	let height = $state(0);

	function sync() {
		const root = document.documentElement;
		const clientHeight = root.clientHeight;
		const scrollHeight = root.scrollHeight;
		const range = scrollHeight - clientHeight;
		if (range <= 1) {
			visible = false;
			return;
		}
		visible = true;
		height = Math.max(48, (clientHeight / scrollHeight) * clientHeight);
		top = (root.scrollTop / range) * (clientHeight - height);
	}

	onMount(() => {
		const root = document.documentElement;
		root.classList.add('overlay-scroll');
		sync();
		const observer = new ResizeObserver(sync);
		observer.observe(root);
		observer.observe(document.body);
		window.addEventListener('scroll', sync, { passive: true });
		window.addEventListener('resize', sync);
		return () => {
			root.classList.remove('overlay-scroll');
			observer.disconnect();
			window.removeEventListener('scroll', sync);
			window.removeEventListener('resize', sync);
		};
	});
</script>

{#if visible}
	<div class="pointer-events-none fixed inset-y-0 right-0 z-50 w-3" aria-hidden="true">
		<div
			class="absolute right-1 w-1.5 rounded-full bg-brand-river/80"
			style:top="{top}px"
			style:height="{height}px"
		></div>
	</div>
{/if}
