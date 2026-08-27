<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge } from '$lib/components/ui/badge';
	import * as Table from '$lib/components/ui/table';
	import { flowCardTitle } from '$lib/conversation-flow/format-answer';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const answersPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/answers`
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
	const kindLabel = (kind: string) => labels[kind] ?? kind;
	const cardHref = (cardId: string) =>
		`${answersPath}/${encodeURIComponent(cardId)}` as `/o/${string}/admin/conversations/${string}/answers/${string}`;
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

	<div class="mt-6 overflow-hidden rounded-xl border bg-background shadow-sm">
		<div class="overflow-x-auto">
			<Table.Root class="min-w-[40rem]">
				<Table.Header class="bg-muted/50">
					<Table.Row>
						<Table.Head>{m.conversation_admin_flow_answers_card()}</Table.Head>
						<Table.Head>{m.conversation_admin_flow_answers_type()}</Table.Head>
						<Table.Head>{m.conversation_admin_flow_answers_count()}</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.cards as card (card.id)}
						<Table.Row class="transition-colors hover:bg-muted/35">
							<Table.Cell class="max-w-xl font-medium">
								<a
									href={resolve(cardHref(card.id))}
									class="block rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									{flowCardTitle(card.config, kindLabel(card.kind))}
									{#if card.status !== 'active'}
										<Badge variant="outline" class="ml-2 align-middle capitalize"
											>{card.status}</Badge
										>
									{/if}
								</a>
							</Table.Cell>
							<Table.Cell class="text-muted-foreground">
								<a href={resolve(cardHref(card.id))} class="block hover:text-foreground">
									{kindLabel(card.kind)}
								</a>
							</Table.Cell>
							<Table.Cell class="tabular-nums text-muted-foreground">
								<a href={resolve(cardHref(card.id))} class="block hover:text-foreground">
									{card.answerCount}
								</a>
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell colspan={3} class="h-28 text-center text-muted-foreground">
								{m.conversation_admin_flow_answers_empty()}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	</div>
</div>
