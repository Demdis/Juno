<script lang="ts">
	import { untrack } from 'svelte';
	import XIcon from '@lucide/svelte/icons/x';
	import * as m from '$lib/paraglide/messages';
	import { getLocale, type Locale } from '$lib/paraglide/runtime';
	import VoteDisplayToggle from '$lib/components/public-report/vote-display-toggle.svelte';
	import ClusterStatementBarGraph from './cluster-statement-bar-graph.svelte';
	import { clusterColorById, type ClusterMapCluster } from './cluster-map';
	import { formatAgreementPercent } from '$lib/conversation-voting/cluster-statement-results';
	import type {
		ClusterStatementGroupStat,
		ClusterStatementGroupVoteCounts
	} from '$lib/conversation-voting/contracts';
	import type { PublicReportVoteDisplay } from '$lib/public-report/contracts';

	let {
		variant,
		text,
		groups,
		clusters,
		meanAgreementPercentage = 0,
		groupId,
		groupLabel = '',
		agreementPercentage = 0,
		skipPercentage = 0,
		agreementCoefficient = 0,
		disagreementCoefficient = 0,
		skipCoefficient = 0,
		accentColor,
		fill = false,
		voteCounts,
		initialVoteDisplay = 'percentages',
		locale
	}: {
		variant: 'consensus' | 'group';
		text: string;
		groups: readonly ClusterStatementGroupStat[];
		clusters: readonly Pick<ClusterMapCluster, 'id' | 'label'>[];
		meanAgreementPercentage?: number;
		groupId?: string;
		groupLabel?: string;
		agreementPercentage?: number;
		skipPercentage?: number;
		agreementCoefficient?: number;
		disagreementCoefficient?: number;
		skipCoefficient?: number;
		accentColor?: string;
		fill?: boolean;
		/**
		 * Absolute votes per group. When provided, the detail face can switch between percentages
		 * and vote counts; without it the card shows percentages only.
		 */
		voteCounts?: readonly ClusterStatementGroupVoteCounts[];
		initialVoteDisplay?: PublicReportVoteDisplay;
		/** Locale for the card's chrome; defaults to the current UI locale (used by exports). */
		locale?: Locale;
	} = $props();

	let flipped = $state(false);
	let voteDisplay = $state<PublicReportVoteDisplay>(untrack(() => initialVoteDisplay));
	const signal = $derived.by<'agree' | 'disagree' | 'skip'>(() => {
		const weightedSkipCoefficient = 0.25 * skipCoefficient;
		if (
			weightedSkipCoefficient > agreementCoefficient &&
			weightedSkipCoefficient > disagreementCoefficient
		) {
			return 'skip';
		}
		return agreementCoefficient >= disagreementCoefficient ? 'agree' : 'disagree';
	});
	/** Consensus where the groups share disagreement rather than agreement. */
	const negativeConsensus = $derived(variant === 'consensus' && meanAgreementPercentage < 0.5);
	const chartMetric = $derived(
		negativeConsensus ? 'disagreement' : signal === 'skip' ? 'skip' : 'agreement'
	);
	const accent = $derived(
		accentColor ??
			(variant === 'group' && groupId
				? clusterColorById(
						clusters.map((cluster) => ({
							id: cluster.id,
							label: cluster.label,
							centerX: 0,
							centerY: 0
						})),
						groupId
					)
				: undefined)
	);
	const title = $derived(
		variant === 'consensus'
			? negativeConsensus
				? m.conversation_cluster_statement_consensus_disagree_title({}, { locale })
				: m.conversation_cluster_statement_consensus_title({}, { locale })
			: signal === 'skip'
				? m.conversation_cluster_statement_group_skips_title({ group: groupLabel }, { locale })
				: signal === 'agree'
					? m.conversation_cluster_statement_group_agrees_title({ group: groupLabel }, { locale })
					: m.conversation_cluster_statement_group_disagrees_title(
							{ group: groupLabel },
							{ locale }
						)
	);
	const showingCounts = $derived(voteCounts !== undefined && voteDisplay === 'counts');
	const formatCount = (value: number) => value.toLocaleString(locale ?? getLocale());
	/** Numerator and denominator behind the plotted share for one group. */
	function shareCounts(votes: ClusterStatementGroupVoteCounts) {
		if (signal === 'skip') return { count: votes.skip, total: votes.participants };
		if (negativeConsensus) return { count: votes.disagree, total: votes.agree + votes.disagree };
		return { count: votes.agree, total: votes.agree + votes.disagree };
	}
	const countLabels = $derived.by(() => {
		if (!showingCounts || !voteCounts) return undefined;
		return new Map(
			voteCounts.map((votes) => {
				const { count, total } = shareCounts(votes);
				return [votes.clusterId, `${formatCount(count)}/${formatCount(total)}`];
			})
		);
	});
	const countDetail = $derived.by(() => {
		if (!showingCounts || !voteCounts) return null;
		const counted = (count: number, total: number) => ({
			count: formatCount(count),
			total: formatCount(total),
			percentage: total === 0 ? 0 : formatAgreementPercent(count / total)
		});
		if (variant === 'consensus') {
			const agree = voteCounts.reduce((sum, votes) => sum + votes.agree, 0);
			const voted = voteCounts.reduce((sum, votes) => sum + votes.agree + votes.disagree, 0);
			return negativeConsensus
				? m.conversation_cluster_statement_consensus_disagree_detail_counts(
						counted(voted - agree, voted),
						{ locale }
					)
				: m.conversation_cluster_statement_consensus_detail_counts(counted(agree, voted), {
						locale
					});
		}
		const own = voteCounts.find((votes) => votes.clusterId === groupId);
		if (!own) return null;
		if (signal === 'skip') {
			return m.conversation_cluster_statement_group_skips_detail_counts(
				{
					...counted(own.skip, own.participants),
					group: groupLabel
				},
				{ locale }
			);
		}
		const voted = own.agree + own.disagree;
		return signal === 'agree'
			? m.conversation_cluster_statement_group_agrees_detail_counts(
					{
						...counted(own.agree, voted),
						group: groupLabel
					},
					{ locale }
				)
			: m.conversation_cluster_statement_group_disagrees_detail_counts(
					{
						...counted(own.disagree, voted),
						group: groupLabel
					},
					{ locale }
				);
	});
	const detail = $derived(
		variant === 'consensus'
			? negativeConsensus
				? m.conversation_cluster_statement_consensus_disagree_detail(
						{ percentage: 100 - formatAgreementPercent(meanAgreementPercentage) },
						{ locale }
					)
				: m.conversation_cluster_statement_consensus_detail(
						{ percentage: formatAgreementPercent(meanAgreementPercentage) },
						{ locale }
					)
			: signal === 'skip'
				? m.conversation_cluster_statement_group_skips_detail(
						{
							percentage: formatAgreementPercent(skipPercentage),
							group: groupLabel
						},
						{ locale }
					)
				: signal === 'agree'
					? m.conversation_cluster_statement_group_agrees_detail(
							{
								percentage: formatAgreementPercent(agreementPercentage),
								group: groupLabel
							},
							{ locale }
						)
					: m.conversation_cluster_statement_group_disagrees_detail(
							{
								percentage: 100 - formatAgreementPercent(agreementPercentage),
								group: groupLabel
							},
							{ locale }
						)
	);

	function toggleVoteDisplay() {
		voteDisplay = voteDisplay === 'counts' ? 'percentages' : 'counts';
	}

	function flip() {
		flipped = !flipped;
	}

	function handleBackKeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		flip();
	}
</script>

<article
	data-slot="cluster-statement-card"
	class="relative w-full [perspective:1200px]"
	class:h-full={fill}
	style:color={accent}
>
	<div
		class="relative w-full transition-transform duration-500 ease-out [transform-style:preserve-3d] motion-reduce:transition-none"
		class:h-full={fill}
		style:transform={flipped ? 'rotateY(180deg)' : 'rotateY(0deg)'}
	>
		<button
			type="button"
			inert={flipped}
			class="flex w-full flex-col gap-2.5 rounded-[16px] rounded-bl-none border border-border bg-card p-4 text-left [backface-visibility:hidden]"
			style:background-color={negativeConsensus
				? 'var(--color-forum-orange-ultralight)'
				: undefined}
			class:h-full={fill}
			class:relative={!flipped}
			class:absolute={flipped}
			class:inset-0={flipped}
			class:pointer-events-none={flipped}
			style:border-color={accent}
			onclick={flip}
			aria-pressed={flipped}
		>
			<div class="flex items-start justify-between gap-3">
				<p class="text-sm leading-5 font-semibold text-foreground" style:color={accent}>{title}</p>
				<ClusterStatementBarGraph {groups} {clusters} metric={chartMetric} />
			</div>
			<p class="text-[15px] leading-6 text-foreground" style:color={accent}>{text}</p>
		</button>

		<div
			role="button"
			tabindex={flipped ? 0 : -1}
			inert={!flipped}
			class="flex w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[16px] rounded-bl-none border border-border bg-card p-4 text-center [backface-visibility:hidden] [transform:rotateY(180deg)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
			style:background-color={negativeConsensus
				? 'var(--color-forum-orange-ultralight)'
				: undefined}
			class:h-full={fill}
			class:relative={flipped}
			class:absolute={!flipped}
			class:inset-0={!flipped}
			class:pointer-events-none={!flipped}
			style:border-color={accent}
			onclick={flip}
			onkeydown={handleBackKeydown}
			aria-label={signal === 'skip'
				? m.conversation_cluster_statement_hide_details()
				: m.conversation_cluster_statement_hide_agreement()}
		>
			<XIcon class="absolute top-3 right-3 size-4 text-foreground" aria-hidden="true" />
			{#key showingCounts}
				<div
					class="flex flex-col items-center gap-2.5 animate-in duration-200 fade-in-0 motion-reduce:animate-none"
				>
					<ClusterStatementBarGraph
						{groups}
						{clusters}
						expanded
						showPercentage
						metric={chartMetric}
						valueLabels={countLabels}
					/>
					<p class="text-sm leading-5 text-foreground" style:color={accent}>
						{countDetail ?? detail}
					</p>
				</div>
			{/key}
		</div>

		{#if voteCounts}
			<!--
				Sibling of the detail face (not nested in its role="button") so the controls stay
				separate. It turns with that face (so `right-2` lands at the visual top left, clear of the
				close icon) and is inert, hence omitted from captures, while the summary face shows.
			-->
			<div
				class="absolute top-2 right-2 [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(1px)]"
				class:pointer-events-none={!flipped}
				inert={!flipped}
			>
				<VoteDisplayToggle display={voteDisplay} ontoggle={toggleVoteDisplay} />
			</div>
		{/if}
	</div>
</article>
