<script lang="ts">
	import { cn } from '$lib/utils';

	/**
	 * The decorative brand pattern from the Juno hero: bubbles, circles, and brackets in rows of
	 * `columns` (two by default). Cells keep a fixed size (`cell`, 7.25rem by default). Give it a height and it shows only
	 * the whole rows that fit: auto-fill makes that many rows, and leftover cells land in 0-height
	 * implicit rows, which render nothing.
	 *
	 * `seed` picks the arrangement. Pass the same seed to the server and browser render (for example
	 * from load data) so a fresh arrangement per visit hydrates without a mismatch.
	 *
	 * Every cell is one box styled only with properties that animate: fill, border widths, corner
	 * radii and inset. A solid shape is a filled box; a bracket is the same box with no fill and two
	 * thick edges (left and bottom for the sharp L, bottom and right with a curve for the hook); a
	 * gap has neither. So any cell can morph into any other when hovered.
	 */
	let {
		seed = 1,
		columns = 2,
		cell: cellSize = '7.25rem',
		class: className
	}: { seed?: number; columns?: number; cell?: string; class?: string } = $props();

	type Cell =
		| { kind: 'solid'; color: string; radius: string }
		| { kind: 'bracket'; shape: 'sharp' | 'round'; color: string }
		| { kind: 'empty' };

	const purple = 'var(--juno-purple)';
	const purpleLight = 'var(--juno-purple-light)';
	const yellow = 'var(--demdis-yellow)';
	const fills = [purple, purple, purpleLight, yellow];
	const bracketColors = [purple, purpleLight];
	// Corner radii (top-left, top-right, bottom-right, bottom-left), all in percent so they
	// interpolate. Tailwind's rounded-full is an "infinite" pixel radius and made the morph snap.
	const shapes = [
		'50% 50% 50% 50%', // circle
		'0 50% 50% 50%', // bubble, sharp top-left
		'50% 0 50% 50%', // bubble, sharp top-right
		'50% 50% 50% 0', // bubble, sharp bottom-left
		'50% 50% 0 50%', // bubble, sharp bottom-right
		'50% 50% 0 0', // top half-circle
		'0 0 50% 50%' // bottom half-circle
	];

	// The brackets' stroke is about an eighth of their width, as in the logo, inset like the old SVG.
	const stroke = $derived(`calc(${cellSize} * 0.0948)`);

	function cellStyle(cell: Cell) {
		if (cell.kind === 'solid') {
			return `inset:0;background-color:${cell.color};border:0 solid ${cell.color};border-radius:${cell.radius}`;
		}
		if (cell.kind === 'bracket') {
			const widths = cell.shape === 'sharp' ? `0 0 ${stroke} ${stroke}` : `0 ${stroke} ${stroke} 0`;
			const radius = cell.shape === 'sharp' ? '0' : '0 0 45% 0';
			return `inset:12%;background-color:transparent;border-style:solid;border-color:${cell.color};border-width:${widths};border-radius:${radius}`;
		}
		return 'inset:30%;background-color:transparent;border:0 solid transparent;border-radius:50%';
	}

	// mulberry32: a small seeded generator, so one seed always gives one arrangement.
	function random(state: number) {
		return () => {
			state = (state + 0x6d2b79f5) | 0;
			let t = Math.imul(state ^ (state >>> 15), 1 | state);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	function arrange(seed: number): Cell[] {
		const next = random(Math.floor(seed * 4294967296));
		const pick = <T,>(items: T[]) => items[Math.floor(next() * items.length)];
		const cells: Cell[] = [];
		let brackets = 0;
		let yellows = 0;
		let gaps = 0;
		// Enough rows to fill a very tall hero; only the rows that fit are shown.
		for (let row = 0; row < 16; row += 1) {
			// Accent limits apply per block of five rows, so any visible stretch has the same mix.
			if (row % 5 === 0) [brackets, yellows, gaps] = [0, 0, 0];
			// The first row is always two solid shapes, so the two-row minimum never looks sparse.
			// Later rows may swap one cell for a bracket (two per block) or a gap (one per block).
			const accent = row > 0 && next() < 0.45 ? Math.floor(next() * columns) : -1;
			for (let column = 0; column < columns; column += 1) {
				if (column === accent && brackets < 2 && next() < 0.8) {
					brackets += 1;
					cells.push({
						kind: 'bracket',
						shape: next() < 0.5 ? 'sharp' : 'round',
						color: pick(bracketColors)
					});
				} else if (column === accent && gaps < 1) {
					gaps += 1;
					cells.push({ kind: 'empty' });
				} else {
					// Yellow is the accent: two per block, never side by side.
					const left = cells.at(-1);
					const nextToYellow = column > 0 && left?.kind === 'solid' && left.color === yellow;
					let color = pick(fills);
					if (color === yellow && (yellows >= 2 || nextToYellow)) color = purple;
					if (color === yellow) yellows += 1;
					cells.push({ kind: 'solid', color, radius: pick(shapes) });
				}
			}
		}
		return cells;
	}

	const cells = $derived(arrange(seed));

	// Hovering a cell gives it a fresh random shape and colour that stays, so moving the pointer
	// around keeps reshuffling the pattern. Overrides are client-only, after hydration.
	let reshuffled = $state<Record<number, Cell>>({});

	function randomCell(): Cell {
		const roll = Math.random;
		// About one hover in five turns into a slim bracket, like the ones in the pattern.
		if (roll() < 0.2) {
			return {
				kind: 'bracket',
				shape: roll() < 0.5 ? 'sharp' : 'round',
				color: bracketColors[Math.floor(roll() * bracketColors.length)]
			};
		}
		return {
			kind: 'solid',
			color: fills[Math.floor(roll() * fills.length)],
			radius: shapes[Math.floor(roll() * shapes.length)]
		};
	}

	function reshuffle(index: number) {
		const current = cellStyle(reshuffled[index] ?? cells[index]);
		let next = randomCell();
		while (cellStyle(next) === current) next = randomCell();
		reshuffled[index] = next;
	}
</script>

<div
	aria-hidden="true"
	class={cn('grid auto-rows-[0] gap-2 overflow-hidden', className)}
	style={`width:calc(${columns} * ${cellSize} + ${columns - 1} * 0.5rem);grid-template-columns:repeat(${columns},minmax(0,1fr));grid-template-rows:repeat(auto-fill,${cellSize})`}
>
	{#each cells as base, index (index)}
		<div role="presentation" class="relative" onpointerenter={() => reshuffle(index)}>
			<!-- The entrance runs in CSS from the server render, so it plays once on load. -->
			<div
				class="cell absolute"
				style={`${cellStyle(reshuffled[index] ?? base)};animation-delay:${index * 70}ms`}
			></div>
		</div>
	{/each}
</div>

<style>
	.cell {
		transition-property: inset, background-color, border-color, border-width, border-radius;
		transition-duration: 500ms;
		transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
		animation: cell-in 600ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
	}

	@keyframes cell-in {
		from {
			opacity: 0;
			transform: scale(0.4);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.cell {
			transition: none;
			animation: none;
		}
	}
</style>
