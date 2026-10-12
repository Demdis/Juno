<script lang="ts">
	import { resolve } from '$app/paths';
	import FlowCardAnswerChart from '$lib/components/flow-card-answers/flow-card-answer-chart.svelte';
	import { formatDecimal, formatPercent } from '$lib/components/flow-card-answers/format';
	import ReachMeter from '$lib/components/flow-card-answers/reach-meter.svelte';
	import StatTile from '$lib/components/flow-card-answers/stat-tile.svelte';
	import { Badge } from '$lib/components/ui/badge';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import type { FlowCardAnswerSummary } from '$lib/conversation-flow/answer-summary';
	import { distributionItemLabel } from '$lib/components/flow-card-answers/format';
	import { flowCardKindLabel, flowCardTitle } from '$lib/conversation-flow/format-answer';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const answersPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/answers`
	);
	const cardHref = (cardId: string) =>
		`${answersPath}/${encodeURIComponent(cardId)}` as `/o/${string}/admin/conversations/${string}/answers/${string}`;
	const formatNumber = (value: number) => value.toLocaleString(getLocale());
	const statusLabel = (status: string) =>
		status === 'archived'
			? m.conversation_admin_answers_status_archived()
			: status === 'draft'
				? m.conversation_admin_answers_status_draft()
				: status;

	const activeCards = $derived(data.cards.filter((card) => card.status === 'active'));
	const totalResponses = $derived(
		data.cards.reduce((total, card) => total + card.summary.responseCount, 0)
	);
	const activeQuestionCards = $derived(
		activeCards.filter((card) => card.summary.presentation !== 'acknowledgement')
	);
	const averageReach = $derived(
		data.participantCount > 0 && activeCards.length > 0
			? activeCards.reduce(
					(total, card) => total + Math.min(card.summary.responseCount / data.participantCount, 1),
					0
				) / activeCards.length
			: null
	);
	const chartCards = $derived(
		data.cards.filter(
			(card) =>
				card.summary.presentation !== 'acknowledgement' &&
				card.summary.presentation !== 'consent' &&
				card.summary.responseCount > 0
		)
	);

	const highlight = (summary: FlowCardAnswerSummary) => {
		if (summary.answeredCount === 0) return null;
		switch (summary.presentation) {
			case 'options':
			case 'agreement': {
				const top = [...summary.distribution].sort((left, right) => right.count - left.count)[0];
				return top && top.count > 0
					? `${distributionItemLabel(top)} · ${formatPercent(top.share)}`
					: null;
			}
			case 'rating':
				return summary.rating?.mean === null || !summary.rating
					? null
					: m.conversation_admin_answers_highlight_mean({
							mean: formatDecimal(summary.rating.mean),
							min: summary.rating.min,
							max: summary.rating.max
						});
			case 'text':
				return m.conversation_admin_answers_highlight_written({
					count: formatNumber(summary.answeredCount)
				});
			case 'email':
				return m.conversation_admin_answers_highlight_provided({
					count: formatNumber(summary.answeredCount)
				});
			default:
				return null;
		}
	};
</script>

<div class="mt-8">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_admin_conversation_navigation_label()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.conversation_admin_flow_answers_title()}
		</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			{m.conversation_admin_flow_answers_description()}
		</p>
	</header>

	<section
		class="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
		aria-label={m.conversation_admin_answers_summary_label()}
	>
		<StatTile
			label={m.conversation_admin_answers_participants()}
			value={formatNumber(data.participantCount)}
			detail={m.conversation_admin_answers_participants_detail()}
		/>
		<StatTile
			label={m.conversation_admin_answers_card_responses()}
			value={formatNumber(totalResponses)}
			detail={m.conversation_admin_answers_card_responses_detail()}
		/>
		<StatTile
			label={m.conversation_admin_answers_average_reach()}
			value={averageReach === null ? '–' : formatPercent(averageReach)}
			detail={m.conversation_admin_answers_average_reach_detail()}
		/>
		<StatTile
			label={m.conversation_admin_answers_active_cards()}
			value={formatNumber(activeCards.length)}
			detail={m.conversation_admin_answers_active_cards_detail({
				count: activeQuestionCards.length
			})}
		/>
	</section>

	<div class="mt-6 overflow-hidden rounded-xl border bg-background shadow-sm">
		<div class="overflow-x-auto">
			<Table.Root class="min-w-[52rem]">
				<Table.Header class="bg-muted/50">
					<Table.Row>
						<Table.Head class="w-16">
							<span aria-hidden="true">#</span>
							<span class="sr-only">{m.conversation_admin_answers_number()}</span>
						</Table.Head>
						<Table.Head>{m.conversation_admin_flow_answers_card()}</Table.Head>
						<Table.Head>{m.conversation_admin_flow_answers_type()}</Table.Head>
						<Table.Head class="text-right">{m.conversation_admin_flow_answers_count()}</Table.Head>
						<Table.Head class="w-40">{m.conversation_admin_answers_reach()}</Table.Head>
						<Table.Head>{m.conversation_admin_answers_highlight()}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.cards as card (card.id)}
						{@const cardHighlight = highlight(card.summary)}
						<Table.Row class="transition-colors hover:bg-muted/35">
							<Table.Cell class="tabular-nums text-muted-foreground">
								<a href={resolve(cardHref(card.id))} class="block hover:text-foreground">
									#{card.number}
								</a>
							</Table.Cell>
							<Table.Cell class="max-w-md font-medium whitespace-normal">
								<a
									href={resolve(cardHref(card.id))}
									class="block rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									{flowCardTitle(card.config, flowCardKindLabel(card.kind))}
									{#if card.status !== 'active'}
										<Badge variant="outline" class="ml-2 align-middle capitalize"
											>{statusLabel(card.status)}</Badge
										>
									{/if}
								</a>
							</Table.Cell>
							<Table.Cell class="text-muted-foreground">{flowCardKindLabel(card.kind)}</Table.Cell>
							<Table.Cell class="text-right tabular-nums">
								{formatNumber(card.summary.responseCount)}
								{#if card.summary.blankCount > 0}
									<span class="block text-xs text-muted-foreground">
										{m.conversation_admin_answers_blank_count({
											count: formatNumber(card.summary.blankCount)
										})}
									</span>
								{/if}
							</Table.Cell>
							<Table.Cell>
								<ReachMeter
									responses={card.summary.responseCount}
									participants={data.participantCount}
								/>
							</Table.Cell>
							<Table.Cell class="max-w-56 truncate text-muted-foreground" title={cardHighlight}>
								{cardHighlight ?? '–'}
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={6} class="h-28 text-center text-muted-foreground">
								{m.conversation_admin_flow_answers_empty()}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	</div>
	<p class="mt-2 text-xs text-muted-foreground">
		{m.conversation_admin_answers_reach_note()}
	</p>

	{#if chartCards.length > 0}
		<section class="mt-10" aria-labelledby="answer-breakdown-heading">
			<h3 id="answer-breakdown-heading" class="text-lg font-semibold tracking-tight">
				{m.conversation_admin_answers_breakdown_title()}
			</h3>
			<div class="mt-4 grid items-start gap-4 lg:grid-cols-2">
				{#each chartCards as card (card.id)}
					<Card.Root class="gap-4">
						<Card.Header>
							<Card.Description>
								<span class="tabular-nums">#{card.number}</span>
								<span aria-hidden="true">·</span>
								{flowCardKindLabel(card.kind)}
								<span aria-hidden="true">·</span>
								{m.conversation_admin_answers_response_count({
									count: card.summary.responseCount
								})}
							</Card.Description>
							<Card.Title class="leading-snug">
								<a
									href={resolve(cardHref(card.id))}
									class="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									{flowCardTitle(card.config, flowCardKindLabel(card.kind))}
								</a>
								{#if card.status !== 'active'}
									<Badge variant="outline" class="ml-1 align-middle capitalize"
										>{statusLabel(card.status)}</Badge
									>
								{/if}
							</Card.Title>
						</Card.Header>
						<Card.Content>
							<FlowCardAnswerChart summary={card.summary} config={card.config} compact />
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		</section>
	{/if}
</div>
