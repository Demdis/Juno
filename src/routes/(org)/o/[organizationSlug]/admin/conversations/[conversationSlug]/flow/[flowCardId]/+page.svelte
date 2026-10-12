<script lang="ts">
	import { resolve } from '$app/paths';
	import * as m from '$lib/paraglide/messages';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import type { PageProps } from './$types';
	import CardForm from '../card-form.svelte';

	let { data, form }: PageProps = $props();
	const flowPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/flow` as `/o/${string}/admin/conversations/${string}/flow`
	);
	const flowHref = $derived(resolve(flowPath));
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
			{m.conversation_admin_flow_edit_card_heading({
				cardType: labels[data.flowCard.kind] ?? m.conversation_admin_flow_special_card()
			})}
			<span class="text-muted-foreground tabular-nums">#{data.flowCard.number}</span>
		</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			{data.flowCard.hasAnswers
				? m.conversation_admin_flow_edit_description_answered()
				: m.conversation_admin_flow_edit_description()}
		</p>
	</header>

	<CardForm
		kind={data.flowCard.kind}
		config={data.flowCard.config}
		initialPosition={data.flowCard.position}
		defaultStep={data.conversation.initialVoteTarget + 1}
		cancelHref={flowHref}
		submitLabel={m.conversation_admin_flow_save_changes()}
		expectedUpdatedAt={data.flowCard.updatedAt}
		hasAnswers={data.flowCard.hasAnswers}
		message={form?.message}
	/>
</div>
