<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('brand-foundation');
</script>

<script lang="ts">
	import { Bracket, Bubble, JunoLogo, type BubbleCorner } from '$lib/components/brand';
	import { Button } from '$lib/components/ui/button';
	import PreviewSection from '../preview-section.svelte';

	let { state }: { state: string } = $props();

	const families = [
		{ name: 'DEMDIS Yellow', token: 'demdis-yellow', hex: ['#FFDA24', '#FFE293', '#FFF8E5'] },
		{ name: 'Forum Orange', token: 'forum-orange', hex: ['#FF5C3F', '#FFB3A6', '#FFDFD9'] },
		{ name: 'Institut Teal', token: 'institut-teal', hex: ['#569FA9', '#8AE9E1', '#D7FFFE'] },
		{ name: 'Juno Purple', token: 'juno-purple', hex: ['#788BFF', '#C1CAFF', '#F0F2FF'] }
	];
	const steps = ['', '-light', '-ultralight'];
	const additions = [
		{ name: 'Purple mist · page', varName: '--juno-purple-mist' },
		{ name: 'Purple ink · links, focus', varName: '--juno-purple-ink', light: true },
		{ name: 'Vote agree', varName: '--vote-agree' },
		{ name: 'Vote disagree', varName: '--vote-disagree' },
		{ name: 'Vote pass', varName: '--vote-pass' }
	];
	const corners: BubbleCorner[] = ['none', 'top-left', 'top-right', 'bottom-left', 'bottom-right'];
</script>

<PreviewSection id="foundation">
	<div class="min-h-full bg-background p-6 text-foreground md:p-10">
		{#if state === 'typography'}
			<div class="mx-auto flex max-w-4xl flex-col gap-8">
				<h1 class="text-display font-bold">How does misinformation affect your daily life?</h1>
				<p class="max-w-3xl text-lead">
					Fake news isn’t just big politics. It’s rumors at school, posts in your feed, arguments
					with family and friends.
				</p>
				<h2 class="text-headline font-bold">Vote on what others said</h2>
				<Bubble class="bg-card p-8">
					<p class="font-serif text-lg text-muted-foreground">
						A community participant thinks that…
					</p>
					<p class="mt-3 font-heading text-headline font-bold">
						AI is not a threat — the threat is that we can't read it between the lines.
					</p>
				</Bubble>
				<h3 class="text-title font-bold">Why do we ask?</h3>
				<p class="max-w-2xl text-lg">
					By sharing your personal experiences, you contribute to our collective understanding of
					how misinformation affects real lives and communities across our countries.
				</p>
				<dl class="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
					<div>
						<dt class="font-heading font-semibold text-foreground">Sora</dt>
						<dd>Headings, logos</dd>
					</div>
					<div>
						<dt class="font-semibold text-foreground">Aktiv Grotesk</dt>
						<dd>Body text · Geist stands in until licensed</dd>
					</div>
					<div>
						<dt class="font-serif font-semibold text-foreground">Freight Text Pro</dt>
						<dd>Quotes, captions · Vollkorn stands in</dd>
					</div>
				</dl>
			</div>
		{:else if state === 'bubbles'}
			<div class="mx-auto flex max-w-4xl flex-col gap-8">
				<div class="grid grid-cols-2 gap-4 sm:grid-cols-5">
					{#each corners as corner (corner)}
						<Bubble
							sharp={corner}
							class="grid aspect-square place-items-center bg-juno-purple text-sm font-semibold"
						>
							{corner}
						</Bubble>
					{/each}
				</div>

				<Bubble sharp="bottom-left" class="bg-juno-purple p-3 md:p-4">
					<Bubble inner sharp="bottom-left" class="bg-card p-6 md:p-8">
						<p class="font-serif text-muted-foreground">A community participant thinks that…</p>
						<p class="mt-3 text-headline font-bold font-heading">
							AI is not a threat — the threat is that we can't read it between the lines.
						</p>
					</Bubble>
					<div class="mt-3 grid grid-cols-3 gap-3 md:mt-4">
						<Button
							shape="pill"
							size="lg"
							class="bg-vote-agree text-foreground hover:bg-vote-agree/80">Agree</Button
						>
						<Button
							shape="pill"
							size="lg"
							class="bg-vote-pass text-foreground hover:bg-vote-pass/80">Pass</Button
						>
						<Button
							shape="pill"
							size="lg"
							class="bg-vote-disagree text-foreground hover:bg-vote-disagree/80">Disagree</Button
						>
					</div>
				</Bubble>

				<Bubble
					sharp="top-right"
					class="flex flex-wrap items-center justify-between gap-4 bg-juno-purple px-8 py-6"
				>
					<p class="font-heading text-lg font-bold">
						Preliminary results are in the public report.
					</p>
					<Button
						shape="pill"
						size="lg"
						class="bg-foreground text-background hover:bg-foreground/85">View report</Button
					>
				</Bubble>
			</div>
		{:else if state === 'elements'}
			<div class="mx-auto flex max-w-4xl flex-col gap-10">
				<div class="flex flex-wrap items-end gap-10">
					<JunoLogo class="h-16" />
					<JunoLogo tone="mono" class="h-16" />
					<div class="rounded-lg bg-foreground p-4 text-background">
						<JunoLogo tone="mono" class="h-12" />
					</div>
					<img src="/brand/demdis-juno.svg" alt="DEMDIS Juno" class="h-10" />
				</div>
				<div class="flex flex-wrap items-center gap-6 text-juno-purple">
					<Bracket class="size-16" />
					<Bracket shape="round" class="size-16" />
					<Bracket corner="top-left" class="size-16 text-foreground" />
					<Bracket shape="round" corner="top-right" class="size-16 text-demdis-yellow" />
					<Bracket shape="round" corner="bottom-left" class="size-16 text-juno-purple-light" />
				</div>
			</div>
		{:else}
			<div class="mx-auto grid max-w-5xl gap-6">
				{#each families as family (family.token)}
					<div>
						<p class="mb-2 font-heading font-semibold">{family.name}</p>
						<div class="grid grid-cols-3 gap-3">
							{#each steps as step, i (step)}
								<Bubble
									inner
									sharp="top-left"
									class="h-24 p-4 text-sm"
									style="background: var(--{family.token}{step})"
								>
									<span class="font-semibold">{family.token}{step}</span><br />{family.hex[i]}
								</Bubble>
							{/each}
						</div>
					</div>
				{/each}
				<div>
					<p class="mb-2 font-heading font-semibold">Juno web additions</p>
					<div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
						{#each additions as color (color.varName)}
							<Bubble
								inner
								sharp="top-left"
								class={['h-24 p-4 text-sm font-semibold', color.light && 'text-white']}
								style="background: var({color.varName})"
							>
								{color.name}
							</Bubble>
						{/each}
					</div>
				</div>
			</div>
		{/if}
	</div>
</PreviewSection>
