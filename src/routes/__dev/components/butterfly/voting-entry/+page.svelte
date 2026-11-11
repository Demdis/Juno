<script lang="ts">
	import { resolve } from '$app/paths';
	import ButterflyFlight from '$lib/components/butterfly-flight.svelte';

	let replay = $state(0);
	let cardState = $state<'active' | 'completed'>('active');
</script>

<svelte:head>
	<title>Butterfly voting entry lab · Juno</title>
</svelte:head>

<div class="min-h-screen overflow-x-clip bg-background text-foreground">
	{#key replay}
		<ButterflyFlight
			selector="[data-butterfly-anchor='voting-entry-card']"
			size={58}
			entry={{ from: 'random', delayMs: 650 }}
			landingLoopChance={1}
			interactive
			showPath
			actionLabel="Make the butterfly flutter"
		/>
	{/key}

	<header class="relative z-[60] border-b bg-background/90 px-6 py-4 backdrop-blur">
		<div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
			<div class="flex items-center gap-4">
				<a
					class="text-sm text-muted-foreground hover:text-foreground"
					href={resolve('/__dev/components/butterfly')}>← Flight lab</a
				>
				<div>
					<p class="text-xs font-semibold tracking-[0.14em] text-destructive uppercase">
						Local development only
					</p>
					<h1 class="font-heading text-xl">Voting entry lab</h1>
				</div>
			</div>

			<div class="flex items-center gap-2">
				<div class="flex rounded-lg border p-1">
					<button
						class:active={cardState === 'active'}
						class="rounded-md px-3 py-1.5 text-sm"
						onclick={() => (cardState = 'active')}>Active card</button
					>
					<button
						class:active={cardState === 'completed'}
						class="rounded-md px-3 py-1.5 text-sm"
						onclick={() => (cardState = 'completed')}>Completed card</button
					>
				</div>
				<button
					class="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
					onclick={() => (replay += 1)}>Replay entry</button
				>
			</div>
		</div>
	</header>

	<main
		class="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-12 sm:px-8 sm:py-16"
	>
		<p class="mb-3 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
			Entry path preview
		</p>
		<h2 class="mb-10 text-center font-heading text-4xl">How should our city grow?</h2>

		<div class="w-full max-w-[600px]" data-butterfly-anchor="voting-entry-card">
			{#if cardState === 'active'}
				<article
					class="rounded-[28px] border border-border bg-card p-8 shadow-[0_18px_45px_#00000014]"
				>
					<p class="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
						Information
					</p>
					<h3 class="mt-4 font-heading text-3xl">Help shape the future of our city</h3>
					<p class="mt-5 max-w-lg leading-7 text-muted-foreground">
						You will respond to community statements and a few short questions. There are no right
						or wrong answers.
					</p>
				</article>
			{:else}
				<article
					class="rounded-[28px] border border-border bg-card p-10 text-center shadow-[0_18px_45px_#00000014]"
				>
					<div
						class="mx-auto grid size-14 place-items-center rounded-full bg-primary text-2xl text-primary-foreground"
					>
						✓
					</div>
					<p class="mt-5 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
						How should our city grow?
					</p>
					<h3 class="mt-2 font-heading text-3xl">You’re up to date</h3>
					<p class="mx-auto mt-4 max-w-md leading-7 text-muted-foreground">
						You have responded to everything currently available. New statements may appear later.
					</p>
				</article>
			{/if}
		</div>

		<div class="mt-10 rounded-xl border bg-card/80 px-4 py-3 text-sm text-muted-foreground">
			<span class="font-semibold text-[var(--institut-teal)]">Teal</span> is the off-screen start.
			<span class="font-semibold text-[var(--forum-orange)]">Orange</span> is the card perch.
		</div>
	</main>
</div>

<style>
	.active {
		background: var(--muted);
		font-weight: 600;
	}
</style>
