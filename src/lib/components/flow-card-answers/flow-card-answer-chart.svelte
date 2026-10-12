<script lang="ts">
	import ReportVoteBar from '$lib/components/public-report/report-vote-bar.svelte';
	import type { FlowCardAnswerSummary } from '$lib/conversation-flow/answer-summary';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import AnswerShareBars from './answer-share-bars.svelte';
	import RatingHistogram from './rating-histogram.svelte';
	import { formatDecimal } from './format';

	/**
	 * The kind-appropriate visual for one special card: option shares, agreement split, rating
	 * histogram, or answered/blank counts with recent free-text samples.
	 */
	let {
		summary,
		config,
		compact = false,
		showSamples = true
	}: {
		summary: FlowCardAnswerSummary;
		config: Record<string, unknown>;
		compact?: boolean;
		showSamples?: boolean;
	} = $props();

	const configText = (key: string) => {
		const value = config[key];
		return typeof value === 'string' && value.trim() ? value.trim() : null;
	};
	const agreement = $derived({
		agree: summary.distribution.find((item) => item.key === 'agree')?.count ?? 0,
		disagree: summary.distribution.find((item) => item.key === 'disagree')?.count ?? 0,
		skip: summary.distribution.find((item) => item.key === 'skip')?.count ?? 0
	});
	const formatDate = (value: Date) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(value);
</script>

{#if summary.answeredCount === 0 && summary.presentation !== 'acknowledgement'}
	<p class="text-sm text-muted-foreground">
		{summary.responseCount > 0
			? m.conversation_admin_answers_blank_participants({ count: summary.responseCount })
			: m.conversation_admin_answers_no_answers()}
	</p>
{:else if summary.presentation === 'options'}
	<AnswerShareBars items={summary.distribution} limit={compact ? 5 : undefined} />
	<p class="mt-3 text-xs text-muted-foreground">
		{summary.multipleSelection
			? m.conversation_admin_answers_options_share_multiple({ count: summary.answeredCount })
			: m.conversation_admin_answers_options_share({ count: summary.answeredCount })}
	</p>
{:else if summary.presentation === 'agreement'}
	<ReportVoteBar votes={agreement} display="counts" />
{:else if summary.presentation === 'rating' && summary.rating}
	<dl class="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
		<div>
			<dt class="text-xs text-muted-foreground">{m.conversation_admin_answers_mean()}</dt>
			<dd class="text-lg font-semibold">
				{summary.rating.mean === null ? '–' : formatDecimal(summary.rating.mean)}
				<span class="text-xs font-normal text-muted-foreground">
					{m.conversation_admin_answers_scale_range({
						min: summary.rating.min,
						max: summary.rating.max
					})}
				</span>
			</dd>
		</div>
		<div>
			<dt class="text-xs text-muted-foreground">{m.conversation_admin_answers_median()}</dt>
			<dd class="text-lg font-semibold">
				{summary.rating.median === null ? '–' : formatDecimal(summary.rating.median)}
			</dd>
		</div>
	</dl>
	<RatingHistogram
		items={summary.distribution}
		lowLabel={configText('lowLabel')}
		highLabel={configText('highLabel')}
		{compact}
	/>
{:else if summary.presentation === 'text' || summary.presentation === 'email'}
	<p class="text-sm">
		<span class="font-medium"
			>{summary.presentation === 'email'
				? m.conversation_admin_answers_addresses_provided({ count: summary.answeredCount })
				: m.conversation_admin_answers_written_answers({ count: summary.answeredCount })}</span
		>
		{#if summary.blankCount > 0}
			<span class="text-muted-foreground"
				>· {m.conversation_admin_answers_left_blank_count({
					count: summary.blankCount.toLocaleString(getLocale())
				})}</span
			>
		{/if}
	</p>
	{#if summary.presentation === 'email'}
		<p class="mt-1 text-xs text-muted-foreground">{m.conversation_admin_answers_email_hint()}</p>
	{/if}
{:else}
	<p class="text-sm">
		<span class="font-medium">
			{summary.presentation === 'consent'
				? m.conversation_admin_answers_acknowledgements({ count: summary.responseCount })
				: m.conversation_admin_answers_views({ count: summary.responseCount })}
		</span>
	</p>
{/if}

{#if showSamples && summary.samples.length > 0}
	<div class="mt-4">
		<p class="text-xs font-medium text-muted-foreground">
			{summary.presentation === 'options'
				? m.conversation_admin_answers_latest_other_answers()
				: m.conversation_admin_answers_latest_answers()}
		</p>
		<ul class="mt-2 grid gap-2">
			{#each summary.samples as sample (sample.id)}
				<li class="rounded-lg bg-muted/50 px-3 py-2 text-sm">
					<p class="line-clamp-3 whitespace-pre-wrap break-words">{sample.text}</p>
					<time
						class="mt-1 block text-xs text-muted-foreground"
						datetime={sample.answeredAt.toISOString()}>{formatDate(sample.answeredAt)}</time
					>
				</li>
			{/each}
		</ul>
	</div>
{/if}
