<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import BlocksIcon from '@lucide/svelte/icons/blocks';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const flowPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/flow`
	);
	const newCardHref = $derived(`${flowPath}/new`);
	const activeFixedCards = $derived(data.flowCards.filter((card) => card.position !== null));
	const sequenceItems = $derived(
		activeFixedCards
			.map((card) => ({
				id: card.id,
				number: card.number,
				position: card.position ?? 0,
				kind: card.kind,
				title: cardTitle(card.config, card.kind),
				updatedAt: card.updatedAt
			}))
			.sort((left, right) => left.position - right.position)
	);
	const statusMessage = $derived(
		data.created
			? m.conversation_admin_flow_created_status()
			: data.updated
				? m.conversation_admin_flow_updated_status()
				: data.archived
					? m.conversation_admin_flow_removed_status()
					: null
	);
	const editHref = (cardId: string) => `${flowPath}/${encodeURIComponent(cardId)}`;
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
		'sign-in': m.conversation_admin_flow_sign_in_label(),
		'cluster-result': m.conversation_admin_flow_cluster_result_label()
	};
	function kindLabel(kind: string) {
		return labels[kind] ?? kind;
	}
	function cardTitle(config: Record<string, unknown>, kind: string) {
		const candidate = config.title ?? config.prompt ?? config.label;
		return typeof candidate === 'string' && candidate.trim() ? candidate : kindLabel(kind);
	}
	function cardDetail(config: Record<string, unknown>) {
		const candidate = config.body ?? config.description ?? config.label ?? config.placeholder;
		return typeof candidate === 'string' && candidate.trim() ? candidate : null;
	}
	function confirmRemoval(event: SubmitEvent) {
		if (!confirm(m.conversation_admin_flow_remove_confirmation())) {
			event.preventDefault();
		}
	}
</script>

<div class="mt-8">
	<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">
				{m.conversation_admin_flow_conversation_administration()}
			</p>
			<h2 class="mt-1 text-2xl font-semibold tracking-tight">
				{m.conversation_admin_flow_special_cards_title()}
			</h2>
			<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
				{m.conversation_admin_flow_overview_description()}
			</p>
		</div>
		{#if data.conversationPermissions.canManageFlow}
			<Button href={newCardHref}
				><PlusIcon data-icon="inline-start" /> {m.conversation_admin_flow_add_new_card()}</Button
			>
		{/if}
	</header>

	{#if statusMessage}
		<p
			class="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900"
			role="status"
		>
			{statusMessage}
		</p>
	{/if}
	{#if form?.message}
		<p
			class="mt-6 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
			role="alert"
		>
			{form.message}
		</p>
	{/if}

	<section class="mt-8" aria-labelledby="cards-title">
		<div>
			<h3 id="cards-title" class="text-lg font-semibold">
				{m.conversation_admin_flow_cards_heading()}
			</h3>
			<p class="mt-1 text-sm text-muted-foreground">
				{m.conversation_admin_flow_cards_configured({ count: data.flowCards.length })}
			</p>
		</div>

		{#if data.flowCards.length}
			<div class="mt-4 grid gap-4 lg:grid-cols-2">
				{#each data.flowCards as card (card.id)}
					<article class="flex flex-col rounded-xl border bg-background p-5 shadow-sm">
						<div class="flex items-start justify-between gap-4">
							<div class="min-w-0">
								<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									<span class="tabular-nums">#{card.number}</span>
									<span aria-hidden="true">·</span>
									{kindLabel(card.kind)}
								</p>
								<h4 class="mt-2 text-base font-semibold">
									<a
										class="underline-offset-4 hover:underline focus-visible:underline"
										href={resolve(
											'/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/[flowCardId]',
											{
												organizationSlug: data.organization.slug,
												conversationSlug: data.conversation.slug,
												flowCardId: card.id
											}
										)}>{cardTitle(card.config, card.kind)}</a
									>
								</h4>
								{#if cardDetail(card.config)}
									<p class="mt-1 line-clamp-2 text-sm text-muted-foreground">
										{cardDetail(card.config)}
									</p>
								{/if}
							</div>
							{#if card.position !== null}
								<span
									class="shrink-0 rounded-md bg-muted px-2.5 py-1.5 text-xs font-semibold tabular-nums"
									>{m.conversation_admin_flow_step({ step: card.position + 1 })}</span
								>
							{/if}
						</div>

						{#if card.position === null}
							<p
								class="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
							>
								{m.conversation_admin_flow_after_voting_list_note()}
							</p>
						{/if}

						{#if data.conversationPermissions.canManageFlow}
							<div class="mt-auto pt-5">
								<div class="flex flex-wrap gap-2 border-t pt-4">
									<Button href={editHref(card.id)} variant="outline" size="sm">
										<PencilIcon data-icon="inline-start" />
										{m.conversation_admin_flow_edit_card()}
									</Button>
									<form method="POST" action="?/archive" onsubmit={confirmRemoval}>
										<input type="hidden" name="flowCardId" value={card.id} />
										<input type="hidden" name="expectedUpdatedAt" value={card.updatedAt} />
										<Button type="submit" variant="destructive" size="sm">
											<Trash2Icon data-icon="inline-start" />
											{m.conversation_admin_flow_remove()}
										</Button>
									</form>
								</div>
							</div>
						{/if}
					</article>
				{/each}
			</div>
		{:else}
			<div class="mt-4 rounded-xl border border-dashed bg-background p-10 text-center">
				<BlocksIcon class="mx-auto size-7 text-muted-foreground" />
				<p class="mt-3 font-medium">{m.conversation_admin_flow_no_special_cards()}</p>
				<p class="mt-1 text-sm text-muted-foreground">
					{m.conversation_admin_flow_no_special_cards_description()}
				</p>
				{#if data.conversationPermissions.canManageFlow}<Button href={newCardHref} class="mt-5"
						>{m.conversation_admin_flow_add_new_card()}</Button
					>{/if}
			</div>
		{/if}
	</section>

	{#if data.historicalCards.length}
		<section class="mt-8">
			<h3 class="text-lg font-semibold">{m.conversation_admin_answers_status_archived()}</h3>
			<ul class="mt-4 space-y-3">
				{#each data.historicalCards as card (card.id)}
					<li>
						<a
							class="font-medium underline underline-offset-4"
							href={resolve(
								'/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/flow/[flowCardId]',
								{
									organizationSlug: data.organization.slug,
									conversationSlug: data.conversation.slug,
									flowCardId: card.id
								}
							)}>#{card.number} · {cardTitle(card.config, card.kind)}</a
						>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="mt-12" aria-labelledby="order-title">
		<h3 id="order-title" class="text-lg font-semibold">
			{m.conversation_admin_flow_voting_order()}
		</h3>
		<p class="mt-1 max-w-3xl text-sm text-muted-foreground">
			{m.conversation_admin_flow_order_description()}
		</p>

		{#if sequenceItems.length === 0}
			<div class="mt-5 rounded-xl border border-dashed bg-background p-8 text-center">
				<p class="font-medium">{m.conversation_admin_flow_no_positioned_cards()}</p>
				<p class="mt-1 text-sm text-muted-foreground">
					{m.conversation_admin_flow_no_positioned_cards_description()}
				</p>
			</div>
		{:else}
			<div class="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
				{#each sequenceItems as item (item.id)}
					<div class="flex min-w-0 flex-col rounded-xl border bg-background p-4 shadow-sm">
						<p class="text-xs font-medium text-muted-foreground uppercase">
							<span class="tabular-nums">#{item.number}</span>
							<span aria-hidden="true">·</span>
							{m.conversation_admin_flow_step_and_kind({
								step: item.position + 1,
								kind: kindLabel(item.kind)
							})}
						</p>
						<p class="mt-2 line-clamp-3 font-semibold">{item.title}</p>
						{#if data.conversationPermissions.canManageFlow}
							<div class="mt-auto flex items-center gap-1 pt-4">
								<Button
									href={editHref(item.id)}
									variant="ghost"
									size="icon-sm"
									aria-label={m.conversation_admin_flow_edit_card()}
									title={m.conversation_admin_flow_edit_card()}
								>
									<PencilIcon />
								</Button>
								<form method="POST" action="?/archive" onsubmit={confirmRemoval}>
									<input type="hidden" name="flowCardId" value={item.id} />
									<input type="hidden" name="expectedUpdatedAt" value={item.updatedAt} />
									<Button
										type="submit"
										variant="ghost"
										size="icon-sm"
										class="text-destructive hover:bg-destructive/10 hover:text-destructive"
										aria-label={m.conversation_admin_flow_remove()}
										title={m.conversation_admin_flow_remove()}
									>
										<Trash2Icon />
									</Button>
								</form>
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>
