<script lang="ts">
	import { reveal } from './motion';

	type Part = { text: string; hand?: boolean; breakBefore?: boolean };

	/**
	 * A heading whose words slide up one after another, as on demdis.sk/metodika. A `hand` part also
	 * gets a yellow hand-drawn underline. `load` plays on page load (for the hero); otherwise it plays
	 * the first time the heading scrolls into view.
	 */
	let {
		parts,
		as = 'h2',
		load = false
	}: { parts: Part[]; as?: 'h1' | 'h2'; load?: boolean } = $props();

	// Words sit in separate boxes, so the space between them is an explicit text node.
	const space = ' ';

	const groups = $derived.by(() => {
		let index = 0;
		return parts.map((part) => ({
			hand: part.hand ?? false,
			breakBefore: part.breakBefore ?? false,
			words: part.text.split(' ').map((text) => ({ text, index: index++ }))
		}));
	});
</script>

{#snippet words(items: { text: string; index: number }[])}
	{#each items as word, i (word.index)}
		{#if i > 0}{space}{/if}<span class="w"><span style:--wi={word.index}>{word.text}</span></span>
	{/each}
{/snippet}

{#snippet body()}
	{#each groups as group, g (g)}
		{#if g > 0}{space}{/if}
		{#if group.breakBefore}<br class="wide-break" />{/if}
		{#if group.hand}
			<span class="hand">
				{@render words(group.words)}
				<svg class="underline" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true">
					<path class="h1" pathLength="1" d="M4 13C52 7 104 6 158 9S256 15 296 9" />
					<path class="h2" pathLength="1" d="M28 19C92 15 170 14 268 17" />
				</svg>
			</span>
		{:else}
			{@render words(group.words)}
		{/if}
	{/each}
{/snippet}

{#if load}
	<svelte:element this={as} class="split load {as}">{@render body()}</svelte:element>
{:else}
	<svelte:element this={as} class="split {as}" use:reveal>{@render body()}</svelte:element>
{/if}

<style>
	.split {
		margin: 0;
		font-family: var(--font-heading-family);
		font-weight: 700;
		text-wrap: balance;
		--ease: cubic-bezier(0.22, 1, 0.36, 1);
	}

	.h1 {
		font-size: clamp(2.25rem, 1.2rem + 3vw, 3.5rem);
		line-height: 1.34;
		letter-spacing: -0.035em;
	}

	.h2 {
		font-size: clamp(1.75rem, 1.3rem + 1.6vw, 2.5rem);
		line-height: 1.15;
	}

	/* Each word sits in a clipping box and slides up out of it. */
	.w {
		display: inline-block;
		overflow: hidden;
		vertical-align: top;
		padding: 0.25em 0 0.1em;
		margin: -0.25em 0 -0.1em;
	}

	.w > span {
		display: inline-block;
		transition: transform 1.1s var(--ease);
		transition-delay: calc(var(--wi) * 50ms + 100ms);
	}

	.split:global([data-reveal='pending']) .w > span {
		transform: translateY(108%);
	}

	.load .w > span {
		animation: word-in 1.1s var(--ease) both;
		animation-delay: calc(var(--wi) * 50ms + 100ms);
	}

	/* Wide screens keep the hero title to two lines; narrow ones wrap freely. */
	@media (max-width: 760px) {
		.wide-break {
			display: none;
		}
	}

	.hand {
		position: relative;
		display: inline-block;
		white-space: nowrap;
	}

	.underline {
		position: absolute;
		left: -2%;
		bottom: -0.04em;
		width: 104%;
		height: 0.32em;
		overflow: visible;
		pointer-events: none;
	}

	.underline path {
		fill: none;
		stroke: #ffda24;
		stroke-width: 8;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1.02;
		stroke-dashoffset: 1.02;
	}

	.underline .h2 {
		stroke-width: 5.5;
	}

	.load .underline .h1,
	.split:global([data-reveal='in']) .underline .h1 {
		animation: draw 0.75s cubic-bezier(0.65, 0, 0.35, 1) 0.7s forwards;
	}

	.load .underline .h2,
	.split:global([data-reveal='in']) .underline .h2 {
		animation: draw 0.55s cubic-bezier(0.65, 0, 0.35, 1) 1.3s forwards;
	}

	@keyframes word-in {
		from {
			transform: translateY(108%);
		}
	}

	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.w > span,
		.load .w > span {
			animation: none;
			transition: none;
		}

		.underline path {
			animation: none !important;
			stroke-dashoffset: 0;
		}
	}
</style>
