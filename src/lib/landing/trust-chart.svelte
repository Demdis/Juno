<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { formatPercent, reveal } from './motion';

	// Share of a representative panel agreeing with statements about trust, across three
	// conversations of Fórum Slovensko 2025/26 (demdis.sk/metodika).
	const columns = [96, 263, 430];
	const months = [m.landing_trust_month_1, m.landing_trust_month_2, m.landing_trust_month_3];
	const gridLines = [20, 80, 140, 200, 260];
	const lines = [
		{ color: '#e0a800', gain: 15, label: m.landing_trust_1, y: [236, 194, 146] },
		{ color: '#788bff', gain: 11, label: m.landing_trust_2, y: [104, 44, 38] },
		{ color: '#15162e', gain: 9, label: m.landing_trust_3, y: [122, 68, 68] },
		{ color: '#569fa9', gain: 9, label: m.landing_trust_4, y: [158, 116, 104] }
	];
</script>

<figure class="panel" use:reveal>
	<h3>{m.landing_trust_title()}</h3>
	<div class="grid">
		<svg viewBox="0 0 480 300" role="img" aria-label={m.landing_trust_label()}>
			{#each gridLines as y, i (y)}
				<line x1="56" y1={y} x2="470" y2={y} class="grid-line" class:base={i === 4} />
				<text x="44" y={y + 4} class="y-label">{formatPercent(0.9 - i * 0.1)}</text>
			{/each}
			{#each months as month, i (i)}
				<text x={columns[i]} y="288" class="x-label">{month()}</text>
			{/each}
			{#each lines as line (line.color)}
				<g class="line" style:--c={line.color}>
					<polyline pathLength="1" points={columns.map((x, i) => `${x},${line.y[i]}`).join(' ')} />
					{#each columns as x, i (x)}
						<circle cx={x} cy={line.y[i]} r="6" />
					{/each}
				</g>
			{/each}
		</svg>
		<ul class="legend">
			{#each lines as line (line.color)}
				<li style:--c={line.color}>
					<b>{m.landing_trust_points({ count: line.gain })}</b>
					<span>{line.label()}</span>
				</li>
			{/each}
		</ul>
	</div>
	<figcaption>
		{m.landing_trust_caption()} · {m.landing_trust_source_label()}
		<a href="https://www.demdis.sk/sprava-o-vysledkoch-a-dopade-fora-slovensko-2025-2026/">
			{m.landing_trust_source_link()}
		</a>
	</figcaption>
</figure>

<style>
	.panel {
		margin: 0;
		padding: clamp(20px, 2.6vw, 36px);
		border: 1px solid #dfe3ff;
		border-radius: 24px 24px 24px 0;
		background: #f0f2ff;
		color: #15162e;
		--ease: cubic-bezier(0.22, 1, 0.36, 1);
	}

	h3 {
		margin: 0;
		font-family: var(--font-heading-family);
		font-size: clamp(1.25rem, 1.1rem + 0.7vw, 1.75rem);
		text-wrap: balance;
	}

	.grid {
		display: grid;
		grid-template-columns: 1.4fr 1fr;
		gap: clamp(20px, 3vw, 48px);
		align-items: center;
		margin-top: clamp(16px, 2vw, 28px);
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}

	.grid-line {
		stroke: #d7dcff;
		stroke-width: 1;
	}

	.grid-line.base {
		stroke: #b9c1f5;
	}

	.y-label,
	.x-label {
		font-size: 12.5px;
		fill: #34375a;
	}

	.y-label {
		text-anchor: end;
	}

	.x-label {
		text-anchor: middle;
	}

	.line polyline {
		fill: none;
		stroke: var(--c);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 0;
		transition: stroke-dashoffset 1.6s cubic-bezier(0.65, 0, 0.35, 1) 0.3s;
	}

	.line circle {
		fill: var(--c);
		transition: opacity 0.5s ease 1.2s;
	}

	/* The lines draw themselves when the panel scrolls into view. */
	.panel:global([data-reveal='pending']) .line polyline {
		stroke-dashoffset: 1;
	}

	.panel:global([data-reveal='pending']) .line circle {
		opacity: 0;
	}

	.legend {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.legend li {
		position: relative;
		padding-left: 30px;
	}

	.legend li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.35em;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--c);
	}

	.legend b {
		display: block;
		font-family: var(--font-heading-family);
		font-size: clamp(1.375rem, 1.2rem + 0.6vw, 1.75rem);
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.legend span {
		font-size: 15px;
		line-height: 1.45;
		color: #34375a;
	}

	figcaption a {
		font-weight: 600;
		color: #3b4194;
		text-underline-offset: 3px;
	}

	figcaption {
		margin-top: 20px;
		font-size: 13px;
		line-height: 1.5;
		color: #34375a;
	}

	@media (max-width: 640px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.line polyline,
		.line circle {
			transition: none;
		}
	}
</style>
