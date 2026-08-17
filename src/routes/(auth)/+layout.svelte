<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<main class="grid min-h-screen place-items-center bg-muted/40 px-4 py-12">
	<div class="w-full max-w-sm">
		<a class="mb-8 flex justify-center" href={resolve('/')}>
			<img class="h-auto w-32" src={asset('/brand/logo/juno-logo.svg')} alt="Juno" />
		</a>
		{@render children()}
	</div>
</main>
