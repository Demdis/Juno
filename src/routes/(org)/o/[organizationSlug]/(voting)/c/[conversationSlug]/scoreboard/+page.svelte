<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import TrophyIcon from '@lucide/svelte/icons/trophy';
	import { resolveAmbassadorScoreboardText } from '$lib/ambassador-scoreboard';
	import { Bubble, SiteFooter } from '$lib/components/brand';
	import { MarkdownRenderer } from '$lib/components/markdown';
	import OverlayScrollbar from '$lib/components/overlay-scrollbar.svelte';
	import { VotingLanguageSelector } from '$lib/components/voting';
	import * as m from '$lib/paraglide/messages';
	import { getLocale, isLocale, setLocale } from '$lib/paraglide/runtime';
	import { cn } from '$lib/utils';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let selectedLanguage = $state(
		untrack(() => {
			const locale = getLocale();
			return data.conversation.languages.some((language) => language.code === locale)
				? locale
				: data.uiLanguage;
		})
	);
	const text = $derived(
		resolveAmbassadorScoreboardText(
			data.scoreboard.content,
			selectedLanguage,
			data.conversation.defaultLanguage
		)
	);
	const title = $derived(text.title ?? data.conversation.title);
	const numberFormat = $derived(new Intl.NumberFormat(selectedLanguage));
	// Gold, silver, bronze: drawn rather than emoji so they look the same on every device.
	const medalClasses = [
		'bg-demdis-yellow ring-[#d4a800]',
		'bg-[#e4e7f0] ring-[#a9aec2]',
		'bg-[#f3c49b] ring-[#c98a55]'
	];

	onMount(() => {
		const locale = getLocale();
		if (data.conversation.languages.some((language) => language.code === locale)) {
			selectedLanguage = locale;
		}
	});

	async function chooseLanguage(language: string) {
		if (isLocale(language)) {
			await setLocale(language);
			return;
		}
		selectedLanguage = language;
	}
</script>

<svelte:head>
	<title>{title} · {data.conversation.title}</title>
</svelte:head>

<div class="relative isolate flex min-h-screen flex-col bg-background text-foreground">
	<OverlayScrollbar />
	<main class="relative z-10 mx-auto w-full max-w-[880px] flex-1 px-4 py-8 sm:px-8 sm:py-12">
		<div class="mb-5 flex flex-wrap items-center justify-between gap-2">
			<a
				href={resolve(`/o/${data.organization.slug}/c/${data.conversation.slug}`)}
				class="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card/90 px-3 text-sm font-semibold backdrop-blur transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
			>
				<ArrowLeftIcon class="size-4" />
				{m.conversation_ambassador_scoreboard_back()}
			</a>
			<VotingLanguageSelector
				languages={data.conversation.languages}
				currentLanguage={selectedLanguage}
				feedbackEnabled={data.feedbackEnabled}
				onchange={chooseLanguage}
			/>
		</div>

		<Bubble as="header" sharp="bottom-left" class="bg-primary px-6 py-8 sm:px-10 sm:py-10">
			<h1
				class="font-heading text-3xl leading-[1.1] text-balance [overflow-wrap:anywhere] sm:text-5xl"
			>
				{title}
			</h1>
			{#if text.descriptionMarkdown}
				<Bubble
					inner
					class="mt-6 bg-card px-5 py-4 text-base leading-7 sm:px-6 sm:py-5 [&_a]:text-juno-purple-ink [&_a]:underline"
				>
					<MarkdownRenderer markdown={text.descriptionMarkdown} />
				</Bubble>
			{/if}
		</Bubble>

		<Bubble
			as="section"
			class="mt-5 bg-card p-3 sm:p-4"
			aria-label={m.conversation_ambassador_scoreboard_ranking_label()}
		>
			{#if data.scoreboard.ranking.length === 0}
				<p class="px-4 py-10 text-center text-muted-foreground">
					{m.conversation_ambassador_scoreboard_empty()}
				</p>
			{:else}
				<table class="w-full border-separate border-spacing-y-1.5">
					<thead>
						<tr class="text-left text-sm text-muted-foreground">
							<th scope="col" class="w-16 px-3 py-1 text-center font-medium sm:w-20">
								<span class="sr-only">{m.conversation_ambassador_scoreboard_column_rank()}</span>#
							</th>
							<th scope="col" class="px-3 py-1 font-medium"
								>{m.conversation_ambassador_scoreboard_column_ambassador()}</th
							>
							<th scope="col" class="px-4 py-1 text-right font-medium"
								>{m.conversation_ambassador_scoreboard_column_votes()}</th
							>
						</tr>
					</thead>
					<tbody>
						{#each data.scoreboard.ranking as entry, index (index)}
							{@const highlighted = index < data.scoreboard.highlightedCount}
							{#if index > 0 && index === data.scoreboard.highlightedCount}
								<tr aria-hidden="true">
									<td colspan="3" class="px-3 pt-1 pb-0.5">
										<div class="border-t-2 border-dashed border-juno-purple-light"></div>
									</td>
								</tr>
							{/if}
							<tr
								class={cn(highlighted ? 'bg-demdis-yellow-ultralight' : 'bg-background')}
								data-highlighted={highlighted || undefined}
							>
								<td class="rounded-l-2xl px-3 py-2.5">
									<span
										class={cn(
											'mx-auto flex size-10 items-center justify-center rounded-full font-heading text-base leading-none font-semibold tabular-nums',
											index < medalClasses.length
												? ['ring-2 ring-inset', medalClasses[index]]
												: highlighted
													? 'bg-demdis-white'
													: 'bg-card'
										)}
									>
										{index + 1}
									</span>
								</td>
								<td class="px-3 py-2.5 text-base font-medium [overflow-wrap:anywhere]">
									{entry.name}
									{#if highlighted}
										<span
											class="ml-1.5 inline-flex items-center gap-1 align-middle text-xs font-semibold text-foreground/70"
										>
											<TrophyIcon class="size-3.5" />
											<span class="sr-only">{m.conversation_ambassador_scoreboard_rewarded()}</span>
										</span>
									{/if}
								</td>
								<td
									class="rounded-r-2xl px-4 py-2.5 text-right text-base font-semibold tabular-nums"
								>
									{numberFormat.format(entry.votes)}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		</Bubble>
	</main>
	<SiteFooter />
</div>
