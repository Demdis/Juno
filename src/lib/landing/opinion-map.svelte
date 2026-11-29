<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { reveal } from './motion';
	// Participant map from the Youth Dialogue Forum 2025, as published on demdis.sk/metodika.
	// The fragment is our own static asset, so rendering it as HTML is safe.
	import points from './opinion-map-points.svg?raw';
</script>

<figure class="map" use:reveal>
	<svg viewBox="-200 -150 400 300" role="img" aria-labelledby="landing-map-title">
		<title id="landing-map-title">{m.landing_map_title()}</title>
		<line x1="-200" y1="0" x2="200" y2="0" class="axis" />
		<line x1="0" y1="-150" x2="0" y2="150" class="axis" />
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- static first-party asset -->
		{@html points}
		<text class="label" x="-118.1" y="81.9" text-anchor="end" dominant-baseline="middle">
			{m.landing_map_group_a()}
		</text>
		<text class="label" x="132.1" y="59.7" text-anchor="start" dominant-baseline="middle">
			{m.landing_map_group_b()}
		</text>
		<text class="label" x="-190" y="-125.1" text-anchor="start" dominant-baseline="middle">
			{m.landing_map_group_c()}
		</text>
	</svg>
	<figcaption class="sr-only">{m.landing_map_caption()}</figcaption>
</figure>

<style>
	.map {
		margin: 0;
		overflow: hidden;
		border: 1px solid #c1caff;
		border-radius: 24px 24px 24px 0;
		background: #fff;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
	}

	.axis {
		stroke: #c1caff;
		stroke-opacity: 0.35;
	}

	.label {
		font-family: var(--font-sans-family);
		font-weight: 600;
		font-size: 13px;
		fill: #000;
		stroke: #fff;
		stroke-width: 4;
		paint-order: stroke;
	}

	/* The groups appear one after another when the map scrolls into view. */
	.map :global(.pts),
	.map :global(.terr) {
		transition: opacity 1s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.map:global([data-reveal='pending']) :global(.pts),
	.map:global([data-reveal='pending']) :global(.terr) {
		opacity: 0;
	}

	.map :global(.pts-b) {
		transition-delay: 0.15s;
	}

	.map :global(.pts-c) {
		transition-delay: 0.3s;
	}
</style>
