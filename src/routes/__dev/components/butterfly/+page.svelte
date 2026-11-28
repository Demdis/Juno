<script lang="ts">
	import { resolve } from '$app/paths';
	import ButterflyFlight from '$lib/components/butterfly-flight.svelte';
	import type { ButterflyRoutine } from '$lib/components/butterfly-flight.svelte';

	let lastArrival = $state('welcome');
	let lastRoutine = $state<ButterflyRoutine | null>(null);
	let butterflyFlight: {
		moveTo: (anchor: string) => void;
		runRoutine: (routine?: ButterflyRoutine) => void;
	};
</script>

<svelte:head>
	<title>Butterfly flight lab · Juno</title>
</svelte:head>

<ButterflyFlight
	bind:this={butterflyFlight}
	cycleMs={12000}
	interactive
	showPath
	onarrive={(anchor) => (lastArrival = anchor)}
	onroutine={(routine) => (lastRoutine = routine)}
/>

<main class="min-h-screen bg-background text-foreground">
	<header class="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
		<a
			class="text-sm font-medium text-muted-foreground hover:text-foreground"
			href={resolve('/__dev/components')}>← Component playground</a
		>
		<div class="flex items-center gap-5">
			<a
				class="text-sm font-semibold underline underline-offset-4"
				href={resolve('/__dev/components/butterfly/voting-entry')}>Voting entry lab</a
			>
			<p class="text-xs font-semibold tracking-[0.16em] text-destructive uppercase">
				Local development only
			</p>
		</div>
	</header>

	<section
		class="mx-auto grid min-h-[34rem] max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-[1.1fr_0.9fr]"
	>
		<div data-butterfly-anchor="welcome" class="max-w-2xl">
			<p class="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Flight lab</p>
			<h1 class="mt-4 font-heading text-5xl leading-[1.02] md:text-7xl">
				Four wings. Any destination.
			</h1>
			<p class="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
				The butterfly discovers tagged elements and periodically follows a curved flight path
				between them. Click it while perched for either a flap or a natural figure-eight variant.
			</p>
		</div>

		<div
			data-butterfly-anchor="status"
			class="rounded-3xl border bg-card p-8 shadow-[var(--juno-shadow-medium)]"
		>
			<p class="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
				Current anchor
			</p>
			<p class="mt-3 font-heading text-3xl">{lastArrival}</p>
			<p class="mt-2 text-sm text-muted-foreground">Last routine: {lastRoutine ?? 'none'}</p>
			<div class="mt-6 flex flex-wrap gap-2">
				<button
					class="rounded-lg border px-3 py-2 text-sm font-medium"
					onclick={() => butterflyFlight.runRoutine('flap')}>Flap</button
				>
				<button
					class="rounded-lg border px-3 py-2 text-sm font-medium"
					onclick={() => butterflyFlight.runRoutine('figure-eight')}>Figure-eight variant</button
				>
				<button
					class="rounded-lg border px-3 py-2 text-sm font-medium"
					onclick={() => butterflyFlight.moveTo('listen')}>Move to Listen</button
				>
			</div>
			<div class="mt-8 h-2 overflow-hidden rounded-full bg-muted">
				<div class="h-full w-2/3 rounded-full bg-[var(--forum-orange)]"></div>
			</div>
		</div>
	</section>

	<section class="border-y bg-muted/40">
		<div class="mx-auto grid max-w-6xl gap-6 px-6 py-24 md:grid-cols-3">
			<article data-butterfly-anchor="listen" class="rounded-3xl border bg-card p-7">
				<p class="text-sm font-semibold text-[var(--forum-orange)]">01</p>
				<h2 class="mt-10 font-heading text-3xl">Listen</h2>
				<p class="mt-3 leading-7 text-muted-foreground">
					Create space for people to share what matters.
				</p>
			</article>

			<article data-butterfly-anchor="understand" class="rounded-3xl border bg-card p-7">
				<p class="text-sm font-semibold text-[var(--demdis-yellow)]">02</p>
				<h2 class="mt-10 font-heading text-3xl">Understand</h2>
				<p class="mt-3 leading-7 text-muted-foreground">
					Find the patterns that connect different perspectives.
				</p>
			</article>

			<article data-butterfly-anchor="move" class="rounded-3xl border bg-card p-7">
				<p class="text-sm font-semibold text-[var(--institut-teal)]">03</p>
				<h2 class="mt-10 font-heading text-3xl">Move</h2>
				<p class="mt-3 leading-7 text-muted-foreground">
					Turn shared understanding into meaningful action.
				</p>
			</article>
		</div>
	</section>

	<section class="mx-auto flex min-h-[30rem] max-w-6xl items-center justify-center px-6 py-24">
		<div data-butterfly-anchor="finish" class="max-w-xl text-center">
			<p class="font-heading text-4xl md:text-6xl">Tag it, and the butterfly can find it.</p>
			<code class="mt-8 inline-block rounded-lg bg-muted px-4 py-2 text-sm"
				>data-butterfly-anchor="finish"</code
			>
		</div>
	</section>
</main>
