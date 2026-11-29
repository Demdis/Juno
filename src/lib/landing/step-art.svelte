<script lang="ts">
	import * as m from '$lib/paraglide/messages';

	/** Small animated diagrams for the three steps, adapted from demdis.sk/metodika. */
	let { kind }: { kind: 'votes' | 'statement' | 'clusters' } = $props();

	const votes = [
		['yes', 'no', 'skip', 'yes'],
		['yes', 'yes', 'no', 'skip'],
		['no', 'yes', 'yes', 'yes']
	];
	const groups = [
		{
			cls: 'c',
			color: '#569fa9',
			points: [
				[48, 38],
				[62, 30],
				[74, 48],
				[54, 54],
				[40, 48],
				[70, 36]
			]
		},
		{
			cls: 'b',
			color: '#000',
			points: [
				[132, 36],
				[148, 42],
				[140, 56],
				[126, 50],
				[156, 56],
				[150, 30]
			]
		},
		{
			cls: 'a',
			color: '#788bff',
			points: [
				[76, 88],
				[92, 80],
				[104, 94],
				[118, 86],
				[86, 98],
				[66, 94],
				[108, 78]
			]
		}
	];
	const lines = [
		{ y: 28, w: 112 },
		{ y: 40, w: 92 },
		{ y: 52, w: 58 }
	];
</script>

<div class="art" aria-hidden="true">
	{#if kind === 'votes'}
		<svg viewBox="0 0 122 120" class="matrix">
			{#each votes as row, r (r)}
				{#each row as cell, c (c)}
					<rect
						class={cell}
						x={6 + c * 28}
						y={14 + r * 32}
						width="22"
						height="26"
						rx="6"
						style:--d="{(r * 4 + c) * 60}ms"
					/>
				{/each}
			{/each}
		</svg>
	{:else if kind === 'statement'}
		<svg viewBox="0 0 200 120" class="statement">
			<path
				class="bubble"
				d="M38 12 H162 A14 14 0 0 1 176 26 V50 A14 14 0 0 1 162 64 H24 V26 A14 14 0 0 1 38 12 Z"
			/>
			{#each lines as line, i (i)}
				<rect
					class="text"
					x="38"
					y={line.y}
					width={line.w}
					height="6"
					rx="3"
					style:--d="{i * 160}ms"
				/>
			{/each}
			<rect class="field" x="24" y="82" width="118" height="26" rx="13" />
			<text class="hint" x="38" y="99">{m.landing_vote_input_placeholder()}</text>
			<circle class="send" cx="164" cy="95" r="13" />
			<path class="plus" d="M158 95 H170 M164 89 V101" />
		</svg>
	{:else}
		<svg viewBox="0 0 200 120" class="clusters">
			<ellipse cx="62" cy="44" rx="40" ry="28" fill="#569fa9" />
			<ellipse cx="140" cy="46" rx="34" ry="28" fill="#000" />
			<ellipse cx="96" cy="88" rx="44" ry="24" fill="#788bff" />
			{#each groups as group (group.cls)}
				<g fill={group.color}>
					{#each group.points as [x, y], i (i)}
						<circle cx={x} cy={y} r="4.5" style:--d="{i * 60}ms" />
					{/each}
				</g>
			{/each}
		</svg>
	{/if}
</div>

<style>
	.art {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 150px;
		padding: 12px;
		border-radius: 20px;
		background: #fff;
		--ease: cubic-bezier(0.22, 1, 0.36, 1);
	}

	svg {
		height: 100%;
		width: auto;
		max-width: 100%;
	}

	.yes {
		fill: #bfffbc;
	}

	.no {
		fill: #ffb3a6;
	}

	.skip {
		fill: #dde1ff;
	}

	.clusters ellipse {
		fill-opacity: 0.12;
	}

	.bubble {
		fill: #788bff;
	}

	.text {
		fill: #fff;
		transform-box: fill-box;
		transform-origin: left;
	}

	.field {
		fill: #f0f2ff;
		stroke: #c1caff;
		stroke-width: 1.5;
	}

	.hint {
		font-size: 10px;
		fill: #4a4d6b;
	}

	.send {
		fill: #788bff;
	}

	.plus {
		stroke: #15162e;
		stroke-width: 2.2;
		stroke-linecap: round;
	}

	/* Shapes pop in one after another when the card scrolls into view. */
	.matrix rect,
	.clusters circle,
	.text {
		transition:
			transform 0.6s var(--ease),
			opacity 0.6s var(--ease);
		transition-delay: calc(0.4s + var(--d));
	}

	.matrix rect,
	.clusters circle {
		transform-box: fill-box;
		transform-origin: center;
	}

	:global([data-reveal='pending']) :is(.matrix rect, .clusters circle) {
		transform: scale(0);
		opacity: 0;
	}

	:global([data-reveal='pending']) .text {
		transform: scaleX(0);
	}

	@media (prefers-reduced-motion: reduce) {
		.matrix rect,
		.clusters circle,
		.text {
			transition: none;
		}
	}
</style>
