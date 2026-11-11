<script lang="ts">
	import type { SVGAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils';

	/**
	 * A corner bracket from the logo and pattern: `sharp` is the square L, `round` the curved hook.
	 * `corner` names the corner of the content the bracket wraps. It takes the text colour.
	 */
	let {
		shape = 'sharp',
		corner = shape === 'sharp' ? 'bottom-left' : 'bottom-right',
		class: className,
		...rest
	}: SVGAttributes<SVGSVGElement> & {
		shape?: 'sharp' | 'round';
		corner?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
	} = $props();

	// The source paths draw a bottom-right corner; mirror them for the other three.
	const flip = {
		'bottom-right': '',
		'bottom-left': '-scale-x-100',
		'top-right': '-scale-y-100',
		'top-left': '-scale-100'
	};
</script>

<svg
	viewBox="0 0 188 182"
	fill="currentColor"
	aria-hidden="true"
	class={cn('size-6 shrink-0', flip[corner], className)}
	{...rest}
>
	{#if shape === 'sharp'}
		<path d="M0 157.386H163.386L162.781 0.092L186.748 0L187.445 181.33H0Z" />
	{:else}
		<path
			d="M90.135 181.329H0V157.386H90.135C130.545 157.386 163.26 124.576 163.105 84.206L162.781 0.092L186.748 0L187.072 84.113C187.278 137.743 143.817 181.329 90.135 181.329Z"
		/>
	{/if}
</svg>
