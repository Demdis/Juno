<script lang="ts">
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
	class="w-full max-w-[600px] rounded-[28px] border border-[#cfcfcf] bg-background shadow-[0_18px_45px_#00000014]"
>
	<div class="flex flex-col gap-4 px-5 pt-[30px] pb-7 sm:px-[34px]">
		<header class="flex flex-col gap-2">
			<div class="flex items-center justify-between gap-4">
				<p class="text-xs leading-3 font-bold tracking-[0.12em] text-muted-foreground uppercase">
					{kind}
				</p>
				<span
					class={required
						? 'rounded-full bg-[#fff5c7] px-2.5 py-[7px] text-xs leading-3 font-bold text-[#655400]'
						: 'rounded-full bg-muted px-2.5 py-[7px] text-xs leading-3 font-bold text-muted-foreground'}
				>
					{required ? 'REQUIRED' : 'OPTIONAL'}
				</span>
			</div>
			<h2 class="text-[26px] leading-[34px] font-medium tracking-[-0.008em] text-foreground">
				{prompt}
			</h2>
		</header>

		{@render children()}
	</div>
</section>
