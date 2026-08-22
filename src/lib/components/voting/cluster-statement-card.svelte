<script lang="ts">
	import XIcon from '@lucide/svelte/icons/x';
	import * as m from '$lib/paraglide/messages';
	import ClusterStatementBarGraph from './cluster-statement-bar-graph.svelte';
	import { clusterColorById, type ClusterMapCluster } from './cluster-map';
	import { formatAgreementPercent } from '$lib/conversation-voting/cluster-statement-results';
	import type { ClusterStatementGroupStat } from '$lib/conversation-voting/contracts';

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
		fill = false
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
	} = $props();

	let flipped = $state(false);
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
			? m.conversation_cluster_statement_consensus_title()
			: signal === 'skip'
				? m.conversation_cluster_statement_group_skips_title({ group: groupLabel })
				: signal === 'agree'
					? m.conversation_cluster_statement_group_agrees_title({ group: groupLabel })
					: m.conversation_cluster_statement_group_disagrees_title({ group: groupLabel })
	);
	const detail = $derived(
		variant === 'consensus'
			? m.conversation_cluster_statement_consensus_detail({
					percentage: formatAgreementPercent(meanAgreementPercentage)
				})
			: signal === 'skip'
				? m.conversation_cluster_statement_group_skips_detail({
						percentage: formatAgreementPercent(skipPercentage),
						group: groupLabel
					})
				: signal === 'agree'
					? m.conversation_cluster_statement_group_agrees_detail({
							percentage: formatAgreementPercent(agreementPercentage),
							group: groupLabel
						})
					: m.conversation_cluster_statement_group_disagrees_detail({
							percentage: 100 - formatAgreementPercent(agreementPercentage),
							group: groupLabel
						})
	);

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
			class="flex w-full flex-col gap-2.5 rounded-[16px] border border-border bg-card p-4 text-left [backface-visibility:hidden]"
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
				<ClusterStatementBarGraph
					{groups}
					{clusters}
					metric={signal === 'skip' ? 'skip' : 'agreement'}
				/>
			</div>
			<p class="text-[15px] leading-6 text-foreground" style:color={accent}>{text}</p>
		</button>

		<div
			role="button"
			tabindex={flipped ? 0 : -1}
			inert={!flipped}
			class="flex w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[16px] border border-border bg-card p-4 text-center [backface-visibility:hidden] [transform:rotateY(180deg)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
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
			<ClusterStatementBarGraph
				{groups}
				{clusters}
				expanded
				showPercentage
				metric={signal === 'skip' ? 'skip' : 'agreement'}
			/>
			<p class="text-sm leading-5 text-foreground" style:color={accent}>{detail}</p>
		</div>
	</div>
</article>
