<script lang="ts">
	import { animate } from 'animejs';
	import * as m from '$lib/paraglide/messages';
	import { MarkdownRenderer } from '$lib/components/markdown';
	import ReportAiSummary from './report-ai-summary.svelte';
	import ReportStatCard from './report-stat-card.svelte';
	import { createRandomWavePoints, createWavePath, wavePathAtProgress } from './report-stat-wave';
	import type { PublicReportResult } from '$lib/public-report/contracts';

	let {
		title,
		headerMarkdown = null,
		report,
		language = 'en',
		aiSummaryUrl
	}: {
		title: string;
		headerMarkdown?: string | null;
		report: PublicReportResult;
		language?: string;
		aiSummaryUrl?: string;
	} = $props();

	const number = $derived(new Intl.NumberFormat(language));
	const date = $derived(
		new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric' })
	);
	const duration = $derived.by(() => {
		const end = report.summary.closedAt ?? report.summary.lastVoteAt ?? report.generatedAt;
		const milliseconds = new Date(end).getTime() - new Date(report.summary.startedAt).getTime();
		return Math.max(1, Math.floor(milliseconds / 86_400_000));
	});

	function revealStatCards(node: HTMLElement) {
		const cards = [...node.querySelectorAll<HTMLElement>('[data-slot="report-stat-card"]')];
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const animations: Array<ReturnType<typeof animate>> = [];

		cards.forEach((card, index) => {
			const wave = card.querySelector<SVGPathElement>('[data-wave-path]');
			if (!wave) return;

			const points = createRandomWavePoints();
			if (reduced) {
				wave.setAttribute('d', createWavePath(points));
				return;
			}

			const swell = { t: 0 };
			wave.setAttribute('d', wavePathAtProgress(points, 0));
			animations.push(
				animate(swell, {
					t: 1,
					delay: 160 * index,
					duration: 1260,
					ease: 'outBack(1.45)',
					onUpdate() {
						wave.setAttribute('d', wavePathAtProgress(points, swell.t));
					},
					onComplete() {
						wave.setAttribute('d', wavePathAtProgress(points, 1));
					}
				})
			);
		});

		return {
			destroy() {
				for (const animation of animations) animation.revert();
			}
		};
	}
</script>

<header data-slot="report-summary" class="px-6 pt-8 pb-10 sm:px-10 sm:pt-10 lg:px-12 lg:pt-12">
	<h1
		class="max-w-4xl font-heading text-3xl leading-[1.08] text-balance [overflow-wrap:anywhere] sm:text-5xl lg:text-[58px]"
	>
		{title}
	</h1>
	{#if headerMarkdown}
		<div class="mt-5 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
			<MarkdownRenderer markdown={headerMarkdown} />
		</div>
	{/if}
	{#if aiSummaryUrl}
		<ReportAiSummary url={aiSummaryUrl} />
	{/if}
</header>

<section
	data-slot="report-statistics"
	class="border-y border-dashed border-border px-6 py-10 sm:px-10 lg:px-12 lg:py-12"
	aria-label={m.conversation_report_summary_label()}
>
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" use:revealStatCards>
		<ReportStatCard
			value={number.format(report.summary.participantCount)}
			label={m.conversation_report_participants()}
			tone="green"
		/>
		<ReportStatCard
			value={number.format(report.summary.statementCount)}
			label={m.conversation_report_statements_added()}
			tone="orange"
		/>
		<ReportStatCard
			value={number.format(report.summary.voteCount)}
			label={m.conversation_report_votes()}
			tone="blue"
		/>
		<ReportStatCard
			value={number.format(duration)}
			label={duration === 1 ? m.conversation_report_day() : m.conversation_report_days()}
			tone="rose"
		/>
	</div>
	<p class="mt-8 text-right text-sm text-muted-foreground">
		{report.summary.closedAt ? m.conversation_report_closed() : m.conversation_report_started()}
		<strong class="font-semibold text-foreground"
			>{date.format(new Date(report.summary.closedAt ?? report.summary.startedAt))}</strong
		>
	</p>
</section>
