<script lang="ts">
	import { resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<main class="grid min-h-screen place-items-center bg-muted/40 px-4 py-12">
	<div class="w-full max-w-sm">
		<a class="mb-8 block text-center text-xl font-semibold" href={resolve('/')}>Juno</a>
		{@render children()}
	</div>
</main>
