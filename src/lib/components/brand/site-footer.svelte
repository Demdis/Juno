<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as m from '$lib/paraglide/messages';
	import JunoLogo from './juno-logo.svelte';

	/** The participant-facing footer: optional notes, the Juno logo, optional centered links, and DEMDIS. */
	let { children, links }: { children?: Snippet; links?: Snippet } = $props();
</script>

<footer class="bg-juno-purple-light">
	<div
		class={[
			'mx-auto flex w-full max-w-[1000px] flex-col gap-8 px-4 sm:px-6',
			links ? 'py-5 sm:py-6' : 'py-10 sm:py-14'
		]}
	>
		{#if children}
			<div class="text-base">
				{@render children()}
			</div>
		{/if}
		<div class="flex flex-wrap items-center justify-between gap-6">
			<JunoLogo class="h-10" />
			{#if links}
				<div class="flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm font-medium">
					{@render links()}
				</div>
			{/if}
			<a
				href="https://demdis.sk"
				class="inline-flex items-center gap-2 rounded-sm text-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
			>
				{m.common_created_by()}
				<img src="/brand/demdis-black.svg" alt="DEMDIS" class="h-4" />
			</a>
		</div>
	</div>
</footer>
