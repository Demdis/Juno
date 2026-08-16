<script lang="ts">
	import '@fontsource-variable/geist';
	import '@fontsource/young-serif/400.css';
	import { afterNavigate } from '$app/navigation';
	import { Toaster } from '$lib/components/ui/sonner';
	import { log } from 'evlog/client';
	import './layout.css';

	let { children } = $props();

	afterNavigate(({ to, type }) => {
		log.info({
			action: 'page_view',
			path: to?.url.pathname ?? location.pathname,
			navigation: type
		});
	});
</script>

<svelte:head>
	<meta name="description" content="Juno participant voting platform" />
</svelte:head>

{@render children()}
<Toaster />
