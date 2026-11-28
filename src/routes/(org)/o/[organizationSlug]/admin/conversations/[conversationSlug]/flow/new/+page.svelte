<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Badge } from '$lib/components/ui/badge';
	import * as m from '$lib/paraglide/messages';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import type { PageProps } from './$types';
	import CardForm from '../card-form.svelte';

	let { data, form }: PageProps = $props();
	const flowPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/flow` as `/o/${string}/admin/conversations/${string}/flow`
	);
	const newFlowPath = $derived(
		`${flowPath}/new` as `/o/${string}/admin/conversations/${string}/flow/new`
	);
	const flowHref = $derived(resolve(flowPath));
	const types = [
		{
			kind: 'agreement',
			label: m.conversation_admin_flow_agreement_label(),
			description: m.conversation_admin_flow_agreement_description(),
			group: m.conversation_admin_flow_meta_question_group()
		},
		{
			kind: 'single-select',
			label: m.conversation_admin_flow_single_select_label(),
			description: m.conversation_admin_flow_single_select_description(),
			group: m.conversation_admin_flow_meta_question_group()
		},
		{
			kind: 'multiple-select',
			label: m.conversation_admin_flow_multiple_select_label(),
			description: m.conversation_admin_flow_multiple_select_description(),
			group: m.conversation_admin_flow_meta_question_group()
		},
		{
			kind: 'short-text',
			label: m.conversation_admin_flow_short_text_label(),
			description: m.conversation_admin_flow_short_text_description(),
			group: m.conversation_admin_flow_meta_question_group()
		},
		{
			kind: 'long-text',
			label: m.conversation_admin_flow_long_text_label(),
			description: m.conversation_admin_flow_long_text_description(),
			group: m.conversation_admin_flow_meta_question_group()
		},
		{
			kind: 'email',
			label: m.conversation_admin_flow_email_label(),
			description: m.conversation_admin_flow_email_description(),
			group: m.conversation_admin_flow_meta_question_group()
		},
		{
			kind: 'rating',
			label: m.conversation_admin_flow_rating_label(),
			description: m.conversation_admin_flow_rating_description(),
			group: m.conversation_admin_flow_meta_question_group()
		},
		{
			kind: 'consent',
			label: m.conversation_admin_flow_consent_label(),
			description: m.conversation_admin_flow_consent_description(),
			group: m.conversation_admin_flow_safeguard_group()
		},
		{
			kind: 'text',
			label: m.conversation_admin_flow_information_label(),
			description: m.conversation_admin_flow_information_description(),
			group: m.conversation_admin_flow_content_group()
		},
		{
			kind: 'sign-in',
			label: m.conversation_admin_flow_sign_in_label(),
			description: m.conversation_admin_flow_sign_in_description(),
			group: m.conversation_admin_flow_system_group()
		},
		{
			kind: 'cluster-result',
			label: m.conversation_admin_flow_cluster_result_label(),
			description: m.conversation_admin_flow_cluster_result_description(),
			group: m.conversation_admin_flow_system_group()
		}
	] as const;
	type FlowKind = (typeof types)[number]['kind'];
	const requestedType = $derived(page.url.searchParams.get('type'));
	const selectedType = $derived(
		types.some((item) => item.kind === requestedType) ? (requestedType as FlowKind) : null
	);
	const selectedDefinition = $derived(types.find((item) => item.kind === selectedType));
	const defaultStep = $derived(
		selectedType === 'cluster-result' ? data.conversation.initialVoteTarget + 1 : 1
	);
</script>

<div class="mt-8">
	<a
		href={flowHref}
		class="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
	>
		<ArrowLeftIcon class="size-4" />
		{m.conversation_admin_flow_special_cards()}
	</a>

	<header class="mt-5">
		<p class="text-sm font-medium text-muted-foreground">
			{m.conversation_admin_flow_voting_flow()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.conversation_admin_flow_add_card_title()}
		</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			{m.conversation_admin_flow_add_card_description()}
		</p>
	</header>

	<section class="mt-8" aria-labelledby="type-title">
		<h3 id="type-title" class="text-lg font-semibold">
			{m.conversation_admin_flow_choose_card_type()}
		</h3>
		<div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
			{#each types as item (item.kind)}
				<a
					href={resolve(
						`${newFlowPath}?type=${item.kind}` as `/o/${string}/admin/conversations/${string}/flow/new?${string}`
					)}
					aria-current={selectedType === item.kind ? 'true' : undefined}
					class="rounded-xl border bg-background p-4 transition-colors hover:bg-muted/40 aria-current:border-foreground aria-current:ring-1 aria-current:ring-foreground"
				>
					<Badge variant="outline">{item.group}</Badge>
					<p class="mt-3 font-semibold">{item.label}</p>
					<p class="mt-1 text-sm text-muted-foreground">{item.description}</p>
				</a>
			{/each}
		</div>
	</section>

	{#if selectedType && selectedDefinition}
		<section class="mt-10" aria-labelledby="configuration-title">
			<h3 id="configuration-title" class="text-lg font-semibold">
				{m.conversation_admin_flow_configure_card({ cardType: selectedDefinition.label })}
			</h3>
			<p class="mt-1 text-sm text-muted-foreground">
				{m.conversation_admin_flow_fields_relevant_note()}
			</p>
			{#key selectedType}
				<CardForm
					kind={selectedType}
					{defaultStep}
					cancelHref={flowHref}
					submitLabel={m.conversation_admin_flow_create_card()}
					message={form?.message}
				/>
			{/key}
		</section>
	{/if}
</div>
