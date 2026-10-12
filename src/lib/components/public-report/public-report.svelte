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
		language = 'en',
		languages = [],
		personalizedMap = true,
		aiSummaryUrl
	}: {
		title: string;
		headerMarkdown?: string | null;
		report: PublicReportResult;
		language?: string;
		/** Languages the report offers, for rendering exports in another language. */
		languages?: readonly { code: string; label: string }[];
		personalizedMap?: boolean;
		aiSummaryUrl?: string;
	} = $props();
</script>

<article
	data-slot="public-report"
	class="w-full min-w-0 overflow-hidden rounded-[28px] border border-border bg-card"
>
	<ReportSummary {title} {headerMarkdown} {report} {language} {aiSummaryUrl} />
	<ReportClusterAnalysis {report} {language} {personalizedMap} />
	<ReportStatementsTable statements={report.statements} {language} {languages} />
	<footer
		class="border-t border-border bg-muted/35 px-6 py-6 text-center text-xs text-muted-foreground"
	>
		{m.conversation_report_snapshot_note()}
	</footer>
</article>
