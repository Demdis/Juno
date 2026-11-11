<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		conversationProvenanceFromUrl,
		withConversationProvenance
	} from '$lib/conversation-provenance';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import FileChartColumnIcon from '@lucide/svelte/icons/file-chart-column';
	import HillsBackground from '$lib/components/hills-background.svelte';
	import OverlayScrollbar from '$lib/components/overlay-scrollbar.svelte';
	import { DownloadReportBundle, PublicReport } from '$lib/components/public-report';
	import { resolveConversationSurfaceContent } from '$lib/conversation-surface-content';
	import { VotingLanguageSelector } from '$lib/components/voting';
	import { getLocale, isLocale, setLocale } from '$lib/paraglide/runtime';
	import * as m from '$lib/paraglide/messages';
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
	const returnHref = $derived(
		withConversationProvenance(
			resolve(`/o/${data.organization.slug}/c/${data.conversation.slug}`),
			conversationProvenanceFromUrl(page.url)
		)
	);
	const aiSummaryUrl = $derived(
		data.canGenerateAiSummary
			? `${resolve(`/o/${data.organization.slug}/c/${data.conversation.slug}/report/ai-summary`)}?language=${encodeURIComponent(selectedLanguage)}`
			: undefined
	);
	const reportContent = $derived(
		resolveConversationSurfaceContent(
			data.conversation.reportContent,
			selectedLanguage,
			data.conversation.defaultLanguage
		)
	);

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
	<title>{m.conversation_report_page_title()} · {data.conversation.title}</title>
</svelte:head>

<div class="relative isolate min-h-screen overflow-hidden bg-background text-foreground">
	<OverlayScrollbar />
	<HillsBackground />

	<main
		class="relative z-10 mx-auto w-full max-w-[1180px] px-4 py-8 pb-[clamp(220px,24vw,380px)] sm:px-8 sm:py-12"
	>
		<div class="mb-5 flex flex-wrap items-center justify-between gap-2">
			<!-- eslint-disable svelte/no-navigation-without-resolve -- returnHref wraps resolve() with whitelisted provenance hints. -->
			<a
				href={returnHref}
				class="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card/90 px-3 text-sm font-semibold backdrop-blur transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
			>
				<ArrowLeftIcon class="size-4" />
				{m.conversation_report_back()}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<div class="flex flex-wrap items-center justify-end gap-2">
				{#if data.report}
					<DownloadReportBundle
						report={data.report}
						language={selectedLanguage}
						languages={data.conversation.languages}
						filenameStem={`${data.conversation.slug}-report`}
						bundle={() => ({
							source: { kind: 'public-report' },
							organization: { slug: data.organization.slug },
							conversation: { slug: data.conversation.slug, title: data.conversation.title },
							configuration: null
						})}
						size="sm"
						shape="pill"
						class="bg-card/95 shadow-none backdrop-blur"
					/>
				{/if}
				<VotingLanguageSelector
					languages={data.conversation.languages}
					currentLanguage={selectedLanguage}
					onchange={chooseLanguage}
				/>
			</div>
		</div>
		{#if data.report}
			<PublicReport
				title={data.conversation.title}
				headerMarkdown={reportContent.headerMarkdown}
				report={data.report}
				language={selectedLanguage}
				languages={data.conversation.languages}
				{aiSummaryUrl}
			/>
		{:else}
			<section
				class="rounded-[28px] border border-border bg-card px-6 py-12 text-center sm:px-10 sm:py-14"
			>
				<div
					class="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
				>
					<FileChartColumnIcon class="size-6" />
				</div>
				<h1 class="mx-auto mt-6 max-w-2xl font-heading text-4xl text-balance sm:text-5xl">
					{data.conversation.title}
				</h1>
				<h2 class="mt-10 text-xl font-normal">
					{m.conversation_report_preparing_title()}
				</h2>
				<p class="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
					{m.conversation_report_preparing_description()}
				</p>
			</section>
		{/if}
	</main>
</div>
