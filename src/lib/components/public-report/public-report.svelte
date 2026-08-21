<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import type { PublicReportResult } from '$lib/public-report/contracts';
	import ReportClusterAnalysis from './report-cluster-analysis.svelte';
	import ReportStatementsTable from './report-statements-table.svelte';
	import ReportSummary from './report-summary.svelte';

	let {
		title,
		headerMarkdown = null,
		report,
		language = 'en'
	}: {
		title: string;
		headerMarkdown?: string | null;
		report: PublicReportResult;
		language?: string;
	} = $props();
</script>

<article
	data-slot="public-report"
	class="w-full min-w-0 overflow-hidden rounded-[28px] border border-border bg-card shadow-[0_24px_70px_#183a2a14]"
>
	<ReportSummary {title} {headerMarkdown} {report} {language} />
	<ReportClusterAnalysis {report} {language} />
	<ReportStatementsTable statements={report.statements} {language} />
	<footer
		class="border-t border-border bg-muted/35 px-6 py-6 text-center text-xs text-muted-foreground"
	>
		{m.conversation_report_snapshot_note()}
	</footer>
</article>
