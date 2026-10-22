<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import * as Table from '$lib/components/ui/table';
	import FlowCardAnswerChart from '$lib/components/flow-card-answers/flow-card-answer-chart.svelte';
	import { formatPercent } from '$lib/components/flow-card-answers/format';
	import StatTile from '$lib/components/flow-card-answers/stat-tile.svelte';
	import * as Card from '$lib/components/ui/card';
	import {
		flowCardKindLabel,
		flowCardTitle,
		formatFlowCardAnswer
	} from '$lib/conversation-flow/format-answer';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import CardForm from '../card-form.svelte';
	import { Button } from '$lib/components/ui/button';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const answersHref = $derived(
		resolve(
			`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/flow` as `/o/${string}/admin/conversations/${string}/flow`
		)
	);
	const kindLabel = $derived(flowCardKindLabel(data.card.kind));
	const reach = $derived(
		data.participantCount > 0
			? Math.min((data.summary?.responseCount ?? 0) / data.participantCount, 1)
			: null
	);
	const formatNumber = (value: number) => value.toLocaleString(getLocale());
	const title = $derived(flowCardTitle(data.card.config, kindLabel));
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);
</script>

<div class="mt-8">
	<a
		href={answersHref}
		class="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
	>
		<ArrowLeftIcon class="size-4" />
		{m.conversation_admin_flow_special_cards()}
	</a>

	<header class="mt-5">
		<p class="text-sm font-medium text-muted-foreground">
			<span class="tabular-nums">#{data.card.number}</span>
			<span aria-hidden="true">·</span>
			{kindLabel}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">{title}</h2>
		<p class="mt-2 text-sm text-muted-foreground">
			{#if data.summary}
				{m.conversation_admin_flow_answers_detail_description({
					count: data.summary.responseCount
				})}
			{/if}
			{#if data.card.status !== 'active'}
				<Badge variant="outline" class="ml-2 align-middle capitalize"
					>{data.card.status === 'archived'
						? m.conversation_admin_answers_status_archived()
						: data.card.status === 'draft'
							? m.conversation_admin_answers_status_draft()
							: data.card.status}</Badge
				>
			{/if}
		</p>
	</header>

	{#if data.summary}
		<section
			class="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
			aria-label={m.conversation_admin_answers_summary_label()}
		>
			<StatTile
				label={m.conversation_admin_answers_responses()}
				value={formatNumber(data.summary.responseCount)}
				detail={data.summary.lastResponseAt
					? m.conversation_admin_answers_latest_response({
							date: formatDate(data.summary.lastResponseAt.toISOString())
						})
					: undefined}
			/>
			<StatTile
				label={m.conversation_admin_answers_reach()}
				value={reach === null ? '–' : formatPercent(reach)}
				detail={m.conversation_admin_answers_reach_detail({ count: data.participantCount })}
			/>
			{#if data.summary.presentation !== 'acknowledgement'}
				<StatTile
					label={m.conversation_admin_answers_answered()}
					value={formatNumber(data.summary.answeredCount)}
					detail={data.summary.responseCount > 0
						? m.conversation_admin_answers_answered_detail({
								percent: formatPercent(data.summary.answeredCount / data.summary.responseCount)
							})
						: undefined}
				/>
				<StatTile
					label={m.conversation_admin_answers_left_blank()}
					value={formatNumber(data.summary.blankCount)}
					detail={m.conversation_admin_answers_left_blank_detail()}
				/>
			{/if}
		</section>

		{#if ['options', 'agreement', 'rating'].includes(data.summary.presentation)}
			<Card.Root class="mt-4">
				<Card.Header>
					<Card.Title>{m.conversation_admin_answers_breakdown_title()}</Card.Title>
				</Card.Header>
				<Card.Content>
					<div class="max-w-3xl">
						<FlowCardAnswerChart
							summary={data.summary}
							config={data.card.config}
							showSamples={false}
						/>
					</div>
				</Card.Content>
			</Card.Root>
		{/if}
	{/if}
	{#if data.answers}
		<div class="mt-6 overflow-hidden rounded-xl border bg-background shadow-sm">
			<div class="overflow-x-auto">
				<Table.Root class="min-w-[48rem]">
					<Table.Header class="bg-muted/50">
						<Table.Row>
							<Table.Head>{m.conversation_admin_flow_answers_respondent()}</Table.Head>
							<Table.Head>{m.conversation_admin_flow_answers_response()}</Table.Head>
							<Table.Head>{m.conversation_admin_flow_answers_answered_at()}</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each data.answers as answer (answer.id)}
							<Table.Row>
								<Table.Cell class="align-top">
									{#if answer.respondent.status === 'identified'}
										<p class="font-medium">{answer.respondent.name}</p>
										{#if answer.respondent.email}
											<p class="text-sm text-muted-foreground">{answer.respondent.email}</p>
										{/if}
									{:else}
										<p class="text-muted-foreground">
											{m.conversation_admin_flow_answers_anonymous()}
										</p>
									{/if}
								</Table.Cell>
								<Table.Cell class="max-w-xl whitespace-pre-wrap">
									{formatFlowCardAnswer({
										kind: answer.kind,
										answer: answer.answer,
										config: data.card.config
									})}
								</Table.Cell>
								<Table.Cell class="align-top text-muted-foreground">
									<time datetime={answer.answeredAt}>{formatDate(answer.answeredAt)}</time>
								</Table.Cell>
							</Table.Row>
						{:else}
							<Table.Row>
								<Table.Cell colspan={3} class="h-28 text-center text-muted-foreground">
									{m.conversation_admin_flow_answers_none()}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		</div>
	{/if}
	{#if data.canManageFlow && data.flowCard.status === 'active'}
		<details open={Boolean(form?.message)} class="mt-8 rounded-xl border p-5">
			<summary class="cursor-pointer font-semibold">{m.conversation_admin_flow_edit_card()}</summary
			>
			<p class="mt-3 text-sm text-muted-foreground">
				{data.flowCard.hasAnswers
					? m.conversation_admin_flow_edit_description_answered()
					: m.conversation_admin_flow_edit_description()}
			</p>
			<CardForm
				kind={data.flowCard.kind}
				config={data.flowCard.config}
				initialPosition={data.flowCard.position}
				defaultStep={data.conversation.initialVoteTarget + 1}
				cancelHref={answersHref}
				submitLabel={m.conversation_admin_flow_save_changes()}
				expectedUpdatedAt={data.flowCard.updatedAt}
				hasAnswers={data.flowCard.hasAnswers}
				message={form?.message}
			/>
		</details>
		<form
			class="mt-4"
			method="POST"
			action={answersHref + '?/archive'}
			onsubmit={(event) => {
				if (!confirm(m.conversation_admin_flow_remove_confirmation())) event.preventDefault();
			}}
		>
			<input type="hidden" name="flowCardId" value={data.flowCard.id} />
			<input type="hidden" name="expectedUpdatedAt" value={data.flowCard.updatedAt} />
			<Button type="submit" variant="destructive">{m.conversation_admin_flow_remove()}</Button>
		</form>
	{/if}
</div>
