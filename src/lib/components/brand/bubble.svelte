<script lang="ts" module>
	export type BubbleCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'none';
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	/**
	 * The brand "bublina": a rounded rectangle with equal radii and at most one sharp corner,
	 * which points toward the content it belongs to. Set its colour with a background class.
	 * `inner` uses the smaller radius for a bubble nested inside another bubble.
	 */
	let {
		as = 'div',
		sharp = 'none',
		inner = false,
		class: className,
		children,
		...rest
	}: HTMLAttributes<HTMLElement> & {
		as?: string;
		sharp?: BubbleCorner;
		inner?: boolean;
	} = $props();

	const sharpClass: Record<BubbleCorner, string> = {
		'top-left': 'rounded-tl-none',
		'top-right': 'rounded-tr-none',
		'bottom-left': 'rounded-bl-none',
		'bottom-right': 'rounded-br-none',
		none: ''
	};
</script>

<svelte:element
	this={as}
	data-slot="bubble"
	class={cn(inner ? 'rounded-bubble-inner' : 'rounded-bubble', sharpClass[sharp], className)}
	{...rest}
>
	{@render children?.()}
</svelte:element>
