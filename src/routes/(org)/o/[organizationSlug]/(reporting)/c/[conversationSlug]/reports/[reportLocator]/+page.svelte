<script lang="ts">
	import { untrack } from 'svelte';
	import AggregateCardOutput from '$lib/components/report-configuration/aggregate-card-output.svelte';
	import FileChartColumnIcon from '@lucide/svelte/icons/file-chart-column';
	import HillsBackground from '$lib/components/hills-background.svelte';
	import OverlayScrollbar from '$lib/components/overlay-scrollbar.svelte';
	import { DownloadReportBundle, PublicReport } from '$lib/components/public-report';
	import { VotingLanguageSelector } from '$lib/components/voting';
	import { resolveConversationSurfaceContent } from '$lib/conversation-surface-content';
	import * as m from '$lib/paraglide/messages';
	import { getLocale, isLocale, setLocale } from '$lib/paraglide/runtime';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let selectedLanguage = $state(
		untrack(() =>
			data.conversation.languages.some((language) => language.code === getLocale())
				? getLocale()
				: data.conversation.defaultLanguage
		)
	);
	const reportContent = $derived(
		resolveConversationSurfaceContent(
			data.conversation.reportContent,
			selectedLanguage,
			data.conversation.defaultLanguage
		)
	);

	async function chooseLanguage(language: string) {
		if (isLocale(language)) await setLocale(language);
		selectedLanguage = language;
	}
</script>

<svelte:head>
	<title>{data.reportName ?? m.conversation_report_page_title()} · {data.conversation.title}</title>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

<div class="relative isolate min-h-screen overflow-hidden bg-background text-foreground">
	<OverlayScrollbar />
	<HillsBackground />
	<main
		class="relative z-10 mx-auto w-full max-w-[1180px] px-4 py-8 pb-[clamp(220px,24vw,380px)] sm:px-8 sm:py-12"
	>
		<div class="mb-5 flex flex-wrap items-center justify-end gap-2">
			{#if data.report}
				<DownloadReportBundle
					report={data.report}
					language={selectedLanguage}
					languages={data.conversation.languages}
					filenameStem={`${data.conversation.slug}-report`}
					bundle={() => ({
						source: { kind: 'saved-report' },
						organization: { slug: data.organization.slug },
						conversation: { slug: data.conversation.slug, title: data.conversation.title },
						configuration: data.bundleConfiguration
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
		{#if data.report}
			<PublicReport
				title={data.reportName ?? data.conversation.title}
				headerMarkdown={reportContent.headerMarkdown}
				report={data.report}
				language={selectedLanguage}
				languages={data.conversation.languages}
				personalizedMap={false}
			/>
			{#if data.cardOutput}
				<AggregateCardOutput output={data.cardOutput} />
			{/if}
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
				<h2 class="mt-10 text-xl font-normal">{m.conversation_report_preparing_title()}</h2>
				<p class="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
					{m.conversation_report_preparing_description()}
				</p>
			</section>
		{/if}
	</main>
</div>
