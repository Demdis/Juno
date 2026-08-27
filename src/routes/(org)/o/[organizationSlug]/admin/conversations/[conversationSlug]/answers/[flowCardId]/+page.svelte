<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import * as Table from '$lib/components/ui/table';
	import { flowCardTitle, formatFlowCardAnswer } from '$lib/conversation-flow/format-answer';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const answersHref = $derived(
		resolve(
			`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/answers` as `/o/${string}/admin/conversations/${string}/answers`
		)
	);
	const labels: Record<string, string> = {
		agreement: m.conversation_admin_flow_agreement_label(),
		'single-select': m.conversation_admin_flow_single_select_label(),
		'multiple-select': m.conversation_admin_flow_multiple_select_label(),
		'short-text': m.conversation_admin_flow_short_text_label(),
		'long-text': m.conversation_admin_flow_long_text_label(),
		email: m.conversation_admin_flow_email_label(),
		rating: m.conversation_admin_flow_rating_label(),
		consent: m.conversation_admin_flow_consent_label(),
		text: m.conversation_admin_flow_information_label(),
		'cluster-result': m.conversation_admin_flow_cluster_result_label()
	};
	const kindLabel = labels[data.card.kind] ?? data.card.kind;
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
		{m.conversation_admin_flow_answers_back()}
	</a>

	<header class="mt-5">
		<p class="text-sm font-medium text-muted-foreground">{kindLabel}</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">{title}</h2>
		<p class="mt-2 text-sm text-muted-foreground">
			{m.conversation_admin_flow_answers_detail_description({ count: data.answers.length })}
			{#if data.card.status !== 'active'}
				<Badge variant="outline" class="ml-2 align-middle capitalize">{data.card.status}</Badge>
			{/if}
		</p>
	</header>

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
</div>
