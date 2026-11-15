<script lang="ts">
	import { tick } from 'svelte';
	import type { ConversationProvenance } from '$lib/conversation-provenance';
	import * as m from '$lib/paraglide/messages';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import ClusterReportCard from './cluster-report-card.svelte';
	import ClusterStatementCard from './cluster-statement-card.svelte';
	import { clusterColorById, formatClusterLabel, type ClusterMapCluster } from './cluster-map';
	import {
		clusterStatementResultsAreEmpty,
		clusterStatementTextForLanguage,
		formatAgreementPercent
	} from '$lib/conversation-voting/cluster-statement-results';
	import type {
		ConsensusStatementResult,
		ConversationClusterStatementResults,
		GroupDefiningStatementResult
	} from '$lib/conversation-voting/contracts';

	let {
		results,
		clusters,
		selectedLanguage,
		report,
		myClusterId = null,
		layout = 'carousel'
	}: {
		results: ConversationClusterStatementResults | null;
		clusters: readonly Pick<ClusterMapCluster, 'id' | 'label'>[];
		selectedLanguage: string;
		report: {
			organizationSlug: string;
			conversationSlug: string;
			provenance?: ConversationProvenance;
		} | null;
		myClusterId?: string | null;
		/** `list` stacks every statement with a bar per group, as on the voting page. */
		layout?: 'carousel' | 'list';
	} = $props();

	const empty = $derived(clusterStatementResultsAreEmpty(results));
	const localizedClusterLabel = (cluster: { id: string; label: string }) =>
		formatClusterLabel(cluster, (id) => m.conversation_cluster_group_label({ id }));
	const colorClusters = $derived(
		(clusters.length > 0 ? clusters : (results?.clusters ?? [])).map((cluster) => ({
			id: cluster.id,
			label: localizedClusterLabel(cluster),
			centerX: 0,
			centerY: 0
		}))
	);

	let selectedOverride = $state<string | null>(null);
	const selected = $derived(selectedOverride ?? myClusterId ?? 'consensus');

	const statements = $derived.by(
		(): Array<
			| { kind: 'consensus'; statement: ConsensusStatementResult }
			| {
					kind: 'group';
					groupId: string;
					groupLabel: string;
					statement: GroupDefiningStatementResult;
			  }
		> => {
			if (!results) return [];
			if (selected === 'consensus') {
				return results.consensusStatements.map((statement) => ({ kind: 'consensus', statement }));
			}
			const group = results.groups.find((item) => item.clusterId === selected);
			if (!group) return [];
			return group.statements.map((statement) => ({
				kind: 'group',
				groupId: group.clusterId,
				groupLabel: localizedClusterLabel({ id: group.clusterId, label: group.label }),
				statement
			}));
		}
	);

	const reportAccent = $derived(
		selected === 'consensus' ? 'var(--color-primary)' : 'var(--color-foreground)'
	);
	const slideCount = $derived(statements.length + (report ? 1 : 0));
	let index = $state(0);
	let carousel = $state<HTMLDivElement>();
	const currentIndex = $derived(slideCount === 0 ? 0 : Math.min(index, slideCount - 1));

	function slideElements() {
		return carousel
			? Array.from(carousel.querySelectorAll<HTMLElement>('[data-carousel-slide]'))
			: [];
	}

	function scrollToIndex(nextIndex: number) {
		const slides = slideElements();
		const slide = slides[Math.max(0, Math.min(nextIndex, slides.length - 1))];
		if (!slide || !carousel) return;
		carousel.scrollTo({
			left: slide.offsetLeft - (carousel.clientWidth - slide.clientWidth) / 2,
			behavior: 'smooth'
		});
	}

	function focusSlide(slideIndex: number) {
		if (slideIndex !== currentIndex) scrollToIndex(slideIndex);
	}

	function updateIndexFromScroll() {
		if (!carousel) return;
		const center = carousel.scrollLeft + carousel.clientWidth / 2;
		const slides = slideElements();
		let closestIndex = 0;
		let closestDistance = Number.POSITIVE_INFINITY;
		for (const [slideIndex, slide] of slides.entries()) {
			const distance = Math.abs(slide.offsetLeft + slide.clientWidth / 2 - center);
			if (distance < closestDistance) {
				closestDistance = distance;
				closestIndex = slideIndex;
			}
		}
		index = closestIndex;
	}

	async function selectTab(id: string) {
		selectedOverride = id;
		index = 0;
		await tick();
		carousel?.scrollTo({ left: 0, behavior: 'auto' });
	}
</script>

{#if results && !empty}
	<section
		data-slot="cluster-statement-results"
		class={layout === 'list'
			? 'flex w-full min-w-0 flex-col gap-6'
			: 'flex w-full min-w-0 max-w-[640px] flex-col gap-5'}
		aria-label={m.conversation_cluster_statements_region_label()}
	>
		{#if layout === 'list'}
			<div class="flex flex-col gap-2">
				<h2 class="text-headline font-bold">{m.conversation_cluster_statements_title()}</h2>
				<p class="max-w-3xl text-lg text-muted-foreground">
					{m.conversation_cluster_statements_description()}
				</p>
			</div>
			<div
				class="grid grid-cols-[1.5fr_repeat(var(--groups),1fr)] gap-2 sm:gap-4"
				style:--groups={results.groups.length}
			>
				{#each [{ id: 'consensus', label: m.conversation_cluster_statements_consensus() }, ...results.groups.map( (group) => ({ id: group.clusterId, label: myClusterId === group.clusterId ? m.conversation_cluster_statements_your_group( { group: group.clusterId } ) : group.clusterId }) )] as tab (tab.id)}
					<button
						type="button"
						class={[
							'h-12 truncate rounded-full px-3 font-heading font-bold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:h-14 sm:text-lg',
							selected === tab.id ? 'bg-juno-purple' : 'bg-card hover:bg-juno-purple-light'
						]}
						aria-pressed={selected === tab.id}
						onclick={() => selectTab(tab.id)}
					>
						{tab.label}
					</button>
				{/each}
			</div>
		{:else}
			<div class="flex flex-col gap-1">
				<h3 class="text-base leading-6 font-normal text-foreground">
					{m.conversation_cluster_statements_title()}
				</h3>
				<p class="text-sm leading-5 text-muted-foreground">
					{m.conversation_cluster_statements_description()}
				</p>
			</div>

			<div class="flex flex-wrap items-center justify-center gap-2">
				<button
					type="button"
					class="mr-3 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors"
					class:border-primary={selected === 'consensus'}
					class:bg-primary={selected === 'consensus'}
					class:text-primary-foreground={selected === 'consensus'}
					class:border-border={selected !== 'consensus'}
					class:bg-muted={selected !== 'consensus'}
					class:text-muted-foreground={selected !== 'consensus'}
					aria-pressed={selected === 'consensus'}
					onclick={() => selectTab('consensus')}
				>
					{m.conversation_cluster_statements_consensus()}
				</button>
				{#each results.groups as group (group.clusterId)}
					{@const active = selected === group.clusterId}
					{@const color = clusterColorById(colorClusters, group.clusterId)}
					<button
						type="button"
						class="rounded-full border px-3 py-1.5 text-sm font-medium transition-colors"
						class:text-white={active}
						class:border-border={!active}
						class:bg-muted={!active}
						class:text-muted-foreground={!active}
						style:background-color={active ? color : undefined}
						style:border-color={active ? color : undefined}
						aria-pressed={active}
						onclick={() => selectTab(group.clusterId)}
					>
						{myClusterId === group.clusterId
							? m.conversation_cluster_statements_your_group({ group: group.clusterId })
							: group.clusterId}
					</button>
				{/each}
			</div>
		{/if}
		{#key selected}
			{#if layout === 'list' && statements.length > 0}
				<ul class="flex flex-col gap-4">
					{#each statements as item (item.statement.statementId)}
						<li
							class="grid gap-5 rounded-bubble rounded-tl-none bg-card px-6 py-6 sm:px-10 sm:py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-center md:gap-10"
						>
							<div class="flex flex-col gap-2">
								<p class="font-heading text-title font-bold text-balance">
									{clusterStatementTextForLanguage(item.statement, selectedLanguage)}
								</p>
								<p class="text-muted-foreground">
									{item.kind === 'consensus'
										? m.conversation_cluster_statements_participants_agree({
												percent: formatAgreementPercent(item.statement.meanAgreementPercentage)
											})
										: m.conversation_cluster_statements_group_agrees({
												percent: formatAgreementPercent(item.statement.agreementPercentage),
												group: item.groupId
											})}
								</p>
							</div>
							<dl class="flex flex-col gap-3">
								{#each item.statement.groups as group (group.clusterId)}
									<div class="grid grid-cols-[1.5rem_minmax(0,1fr)_3rem] items-center gap-3">
										<dt class="text-muted-foreground">{group.clusterId}</dt>
										<!-- A neutral track: a purple one reads as a bar at 0% next to the purple group. -->
										<dd class="h-3 overflow-hidden rounded-full bg-foreground/10">
											<div
												class="h-full rounded-full"
												style:width={`${Math.max(0, Math.min(100, formatAgreementPercent(group.percentage)))}%`}
												style:background-color={clusterColorById(colorClusters, group.clusterId)}
											></div>
										</dd>
										<dd class="text-right text-muted-foreground tabular-nums">
											{formatAgreementPercent(group.percentage)}%
										</dd>
									</div>
								{/each}
							</dl>
						</li>
					{/each}
				</ul>
			{:else if layout === 'list'}
				<p
					class="rounded-bubble rounded-tl-none bg-card px-6 py-8 text-center text-muted-foreground"
				>
					{m.conversation_cluster_statements_empty_group()}
				</p>
			{:else if slideCount > 0}
				<div
					class="-mx-4 flex w-[calc(100%+2rem)] flex-col gap-4 overflow-hidden sm:mx-0 sm:w-full [--slide-gap:20px] [--slide-width:min(400px,calc(100vw-80px))] sm:[--slide-gap:24px]"
					data-slot="cluster-statement-carousel"
				>
					<div
						bind:this={carousel}
						class="flex snap-x snap-mandatory gap-[var(--slide-gap)] overflow-x-auto overscroll-x-contain py-6 [padding-inline:calc((100%_-_var(--slide-width))_/_2)] [scroll-padding-inline:calc((100%_-_var(--slide-width))_/_2)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
						onscroll={updateIndexFromScroll}
						aria-label={selected === 'consensus'
							? m.conversation_cluster_statements_consensus_carousel()
							: m.conversation_cluster_statements_group_carousel({
									group: (() => {
										const group = results.groups.find((group) => group.clusterId === selected);
										return group
											? localizedClusterLabel({ id: group.clusterId, label: group.label })
											: selected;
									})()
								})}
					>
						{#each statements as item, slideIndex (item.kind === 'consensus' ? item.statement.statementId : `${item.groupId}-${item.statement.statementId}`)}
							<div data-carousel-slide class="relative w-[var(--slide-width)] shrink-0 snap-center">
								{#if slideIndex !== currentIndex}
									<button
										type="button"
										class="absolute inset-0 z-10 cursor-pointer rounded-[16px]"
										onclick={() => focusSlide(slideIndex)}
										aria-label={m.conversation_cluster_statements_show({
											number: slideIndex + 1
										})}
									></button>
								{/if}
								<div inert={slideIndex !== currentIndex}>
									{#if item.kind === 'consensus'}
										<ClusterStatementCard
											variant="consensus"
											text={clusterStatementTextForLanguage(item.statement, selectedLanguage)}
											groups={item.statement.groups}
											clusters={colorClusters}
											meanAgreementPercentage={item.statement.meanAgreementPercentage}
										/>
									{:else}
										<ClusterStatementCard
											variant="group"
											text={clusterStatementTextForLanguage(item.statement, selectedLanguage)}
											groups={item.statement.groups}
											clusters={colorClusters}
											groupId={item.groupId}
											groupLabel={item.groupLabel}
											agreementPercentage={item.statement.agreementPercentage}
											skipPercentage={item.statement.skipPercentage}
											agreementCoefficient={item.statement.agreementCoefficient}
											disagreementCoefficient={item.statement.disagreementCoefficient}
											skipCoefficient={item.statement.skipCoefficient}
										/>
									{/if}
								</div>
							</div>
						{/each}
						{#if report}
							<div data-carousel-slide class="relative w-[var(--slide-width)] shrink-0 snap-center">
								{#if statements.length !== currentIndex}
									<button
										type="button"
										class="absolute inset-0 z-10 cursor-pointer rounded-[16px]"
										onclick={() => focusSlide(statements.length)}
										aria-label={m.conversation_cluster_report_card_action()}
									></button>
								{/if}
								<div inert={statements.length !== currentIndex}>
									<ClusterReportCard {...report} accent={reportAccent} />
								</div>
							</div>
						{/if}
					</div>

					{#if slideCount > 1}
						<div class="flex items-center justify-center gap-16">
							<button
								type="button"
								class="rounded-md p-1 text-foreground transition-colors hover:bg-muted disabled:opacity-25"
								onclick={() => scrollToIndex(currentIndex - 1)}
								disabled={currentIndex === 0}
								aria-label={m.conversation_cluster_statements_previous()}
							>
								<ChevronLeftIcon class="size-7" strokeWidth={1.6} />
							</button>
							<button
								type="button"
								class="rounded-md p-1 text-foreground transition-colors hover:bg-muted disabled:opacity-25"
								onclick={() => scrollToIndex(currentIndex + 1)}
								disabled={currentIndex >= slideCount - 1}
								aria-label={m.conversation_cluster_statements_next()}
							>
								<ChevronRightIcon class="size-7" strokeWidth={1.6} />
							</button>
						</div>
					{/if}
				</div>
			{:else}
				<p
					class="rounded-[18px] border border-border bg-muted px-4 py-6 text-center text-sm text-muted-foreground"
				>
					{m.conversation_cluster_statements_empty_group()}
				</p>
			{/if}
		{/key}
		{#if layout === 'list' && report}
			<ClusterReportCard {...report} variant="banner" />
		{/if}
	</section>
{/if}
