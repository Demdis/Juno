<script lang="ts">
	import { cn, type WithElementRef } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		class: className,
		children,
		size = 'default',
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & { size?: 'default' | 'sm' } = $props();
</script>

<div
	bind:this={ref}
	data-slot="card"
	data-size={size}
	class={cn(
		'flex flex-col gap-6 rounded-xl border bg-card py-6 text-sm text-card-foreground data-[size=sm]:gap-4 data-[size=sm]:py-4',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
