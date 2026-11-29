<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { reveal } from './motion';

	// Formats compared by reach and by how much opinion they allow, as on demdis.sk/metodika.
	const points = [
		{ x: 86, y: 54, label: m.landing_formats_referendum, labelX: 100, labelY: 59, anchor: 'start' },
		{ x: 196, y: 140, label: m.landing_formats_survey, labelX: 210, labelY: 145, anchor: 'start' },
		{ x: 160, y: 252, label: m.landing_formats_sms, labelX: 174, labelY: 257, anchor: 'start' },
		{ x: 404, y: 262, label: m.landing_formats_email, labelX: 392, labelY: 240, anchor: 'end' }
	] as const;
</script>

<figure class="panel" use:reveal>
	<h3>{m.landing_formats_title()}</h3>
	<svg viewBox="0 0 460 320" role="img" aria-label={m.landing_formats_label()}>
		<defs>
			<marker
				id="landing-formats-arrow"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M0 0L10 5L0 10z" fill="#788bff" />
			</marker>
		</defs>
		<path class="axis" d="M44 290V20" marker-end="url(#landing-formats-arrow)" />
		<path class="axis" d="M44 290H444" marker-end="url(#landing-formats-arrow)" />
		<text class="axis-label" transform="translate(24 155) rotate(-90)" text-anchor="middle">
			{m.landing_formats_axis_y()}
		</text>
		<text class="axis-label" x="244" y="314" text-anchor="middle">{m.landing_formats_axis_x()}</text
		>
		{#each points as point (point.x)}
			<g class="point">
				<circle cx={point.x} cy={point.y} r="7" />
				<text x={point.labelX} y={point.labelY} text-anchor={point.anchor}>{point.label()}</text>
			</g>
		{/each}
		<g class="juno">
			<circle class="ring" cx="330" cy="88" r="22" />
			<circle cx="330" cy="88" r="13" />
			<text x="306" y="94" text-anchor="end">Juno</text>
		</g>
	</svg>
	<figcaption>{m.landing_formats_caption()}</figcaption>
</figure>

<style>
	.panel {
		margin: 0;
		padding: clamp(20px, 2.6vw, 36px);
		border: 1px solid #dfe3ff;
		border-radius: 24px 24px 24px 0;
		background: #f0f2ff;
		color: #15162e;
	}

	h3 {
		margin: 0 0 16px;
		font-family: var(--font-heading-family);
		font-size: clamp(1.25rem, 1.1rem + 0.7vw, 1.75rem);
		text-wrap: balance;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
	}

	.axis {
		fill: none;
		stroke: #788bff;
		stroke-width: 2;
	}

	.axis-label {
		font-family: var(--font-heading-family);
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.14em;
		fill: #15162e;
	}

	.point circle {
		fill: #788bff;
	}

	.point text {
		font-size: 15px;
		fill: #15162e;
	}

	.juno circle {
		fill: #ffd000;
	}

	.juno .ring {
		opacity: 0.35;
		transform-box: fill-box;
		transform-origin: center;
		animation: pulse 3s ease-in-out infinite paused;
	}

	/* The pulse only runs while the section is on screen. */
	:global([data-live='true']) .juno .ring {
		animation-play-state: running;
	}

	.juno text {
		font-family: var(--font-heading-family);
		font-size: 22px;
		font-weight: 700;
		fill: #4f5fd6;
	}

	/* Points drop in when the panel is revealed. */
	.point,
	.juno {
		transition: opacity 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.3s;
	}

	.panel:global([data-reveal='pending']) :is(.point, .juno) {
		opacity: 0;
	}

	figcaption {
		margin-top: 16px;
		font-size: 14px;
		line-height: 1.5;
		color: #34375a;
	}

	@keyframes pulse {
		0%,
		100% {
			transform: scale(0.7);
			opacity: 0.45;
		}
		50% {
			transform: scale(1.15);
			opacity: 0.12;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.juno .ring,
		.point,
		.juno {
			animation: none;
			transition: none;
		}
	}
</style>
