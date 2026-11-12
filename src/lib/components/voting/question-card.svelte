<script lang="ts">
	import { MarkdownRenderer } from '$lib/components/markdown';
	import * as m from '$lib/paraglide/messages';
	import type { Snippet } from 'svelte';

	let {
		kind,
		prompt,
		required = false,
		children
	}: {
		kind: string;
		prompt: string;
		required?: boolean;
		children: Snippet;
	} = $props();
</script>

<section
	data-slot="voting-question-card"
	class="w-full rounded-bubble-inner rounded-bl-none bg-card"
>
	<div class="flex flex-col gap-6 px-5 py-6 sm:px-10 sm:py-9">
		<header class="flex flex-col gap-3">
			<div class="flex items-center justify-between gap-4">
				<p class="font-serif text-lg text-muted-foreground">{kind}</p>
				<span class="rounded-full bg-juno-purple-light px-3 py-1 text-sm font-semibold">
					{required ? m.conversation_form_required() : m.conversation_form_optional()}
				</span>
			</div>
			<div role="heading" aria-level="2">
				<MarkdownRenderer
					markdown={prompt}
					class="font-heading text-[1.5rem] leading-[1.2]! font-bold tracking-[-0.015em] text-balance break-words text-foreground sm:text-[2rem]"
				/>
			</div>
		</header>

		{@render children()}
	</div>
</section>
