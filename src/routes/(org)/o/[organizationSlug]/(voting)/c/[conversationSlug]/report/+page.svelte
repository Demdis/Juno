<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import FileChartColumnIcon from '@lucide/svelte/icons/file-chart-column';
	import HillsBackground from '$lib/components/hills-background.svelte';
	import OverlayScrollbar from '$lib/components/overlay-scrollbar.svelte';
	import * as m from '$lib/paraglide/messages';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const conversationHref = $derived(
		resolve(`/o/${data.organization.slug}/c/${data.conversation.slug}`)
	);
</script>

<svelte:head>
	<title>{m.conversation_public_report_title()} · {data.conversation.title}</title>
</svelte:head>

<div class="relative isolate min-h-screen overflow-hidden bg-background text-foreground">
	<OverlayScrollbar />
	<HillsBackground />
	<main
		class="relative z-10 mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center px-4 py-10 pb-[clamp(240px,28vw,440px)] sm:px-8 sm:py-20"
	>
		<article
			class="flex w-full max-w-[640px] flex-col items-center rounded-[28px] border border-border bg-card px-6 py-10 text-center shadow-[0_18px_45px_#00000014] sm:px-10 sm:py-14"
		>
			<div
				class="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
			>
				<FileChartColumnIcon class="size-6" />
			</div>
			<p class="mt-6 text-xs font-bold tracking-[0.12em] text-primary uppercase">
				{m.conversation_public_report_eyebrow()}
			</p>
			<h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
				{m.conversation_public_report_title()}
			</h1>
			<h2 class="mt-3 text-lg font-medium text-foreground">{data.conversation.title}</h2>
			<p class="mt-5 max-w-lg text-[15px] leading-6 text-muted-foreground">
				{m.conversation_public_report_description()}
			</p>
			<a
				href={conversationHref}
				class="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-semibold transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
			>
				<ArrowLeftIcon class="size-4" />
				{m.conversation_public_report_back()}
			</a>
		</article>
	</main>
</div>
