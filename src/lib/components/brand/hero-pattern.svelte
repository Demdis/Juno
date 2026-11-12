<script lang="ts">
	import { cn } from '$lib/utils';
	import Bracket from './bracket.svelte';

	/**
	 * The decorative brand pattern from the Juno hero: bubbles, circles, and brackets in rows of two.
	 * Cells keep a fixed size (7.25rem, two to a 15rem column). Give it a height and it shows only
	 * the whole rows that fit: auto-fill makes that many rows, and leftover cells land in 0-height
	 * implicit rows, which render nothing.
	 *
	 * `seed` picks the arrangement. Pass the same seed to the server and browser render (for example
	 * from load data) so a fresh arrangement per visit hydrates without a mismatch.
	 */
	let { seed = 1, class: className }: { seed?: number; class?: string } = $props();

	type Cell =
		| { kind: 'solid'; class: string; yellow: boolean }
		| { kind: 'bracket'; shape: 'sharp' | 'round'; class: string }
		| { kind: 'empty' };

	// Full class strings so Tailwind finds them.
	const fills = ['bg-juno-purple', 'bg-juno-purple', 'bg-juno-purple-light', 'bg-demdis-yellow'];
	const shapes = [
		'rounded-full',
		'rounded-[50%] rounded-tl-none',
		'rounded-[50%] rounded-tr-none',
		'rounded-[50%] rounded-bl-none',
		'rounded-[50%] rounded-br-none',
		'rounded-t-full',
		'rounded-b-full'
	];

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
			const accent = row > 0 && next() < 0.45 ? Math.floor(next() * 2) : -1;
			for (let column = 0; column < 2; column += 1) {
				if (column === accent && brackets < 2 && next() < 0.8) {
					brackets += 1;
					cells.push({
						kind: 'bracket',
						shape: next() < 0.5 ? 'sharp' : 'round',
						class: next() < 0.5 ? 'text-juno-purple' : 'text-juno-purple-light'
					});
				} else if (column === accent && gaps < 1) {
					gaps += 1;
					cells.push({ kind: 'empty' });
				} else {
					// Yellow is the accent: two per block, never side by side.
					const left = cells.at(-1);
					const nextToYellow = column === 1 && left?.kind === 'solid' && left.yellow;
					let fill = pick(fills);
					if (fill === 'bg-demdis-yellow' && (yellows >= 2 || nextToYellow)) {
						fill = 'bg-juno-purple';
					}
					if (fill === 'bg-demdis-yellow') yellows += 1;
					cells.push({
						kind: 'solid',
						class: `${pick(shapes)} ${fill}`,
						yellow: fill === 'bg-demdis-yellow'
					});
				}
			}
		}
		return cells;
	}

	const cells = $derived(arrange(seed));
</script>

<div
	aria-hidden="true"
	class={cn(
		'grid w-60 auto-rows-[0] grid-cols-2 grid-rows-[repeat(auto-fill,7.25rem)] gap-2 overflow-hidden',
		className
	)}
>
	{#each cells as cell, index (index)}
		{#if cell.kind === 'solid'}
			<div class={cell.class}></div>
		{:else if cell.kind === 'bracket'}
			<Bracket
				shape={cell.shape}
				corner={cell.shape === 'sharp' ? 'bottom-left' : 'bottom-right'}
				class={cn('size-full p-[12%]', cell.class)}
			/>
		{:else}
			<div></div>
		{/if}
	{/each}
</div>
