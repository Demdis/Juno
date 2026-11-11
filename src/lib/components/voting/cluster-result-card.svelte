<script lang="ts">
	import Loader2Icon from '@lucide/svelte/icons/loader-2';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { animate } from 'animejs';
	import { MarkdownRenderer } from '$lib/components/markdown';
	import type { ParticipantClusterResult } from '$lib/conversation-voting/contracts';
	import * as m from '$lib/paraglide/messages';
	import { CLUSTER_MAP_ELEMENT_ID, formatClusterLabel } from './cluster-map';
	import VotingActionButton from './voting-action-button.svelte';

	let {
		result,
		title,
		body,
		pending = false,
		disabled = false,
		oncontinue
	}: {
		result: ParticipantClusterResult;
		title?: string;
		body?: string;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: () => void | Promise<void>;
	} = $props();

	const blocked = $derived(pending || disabled);
	const groupLabel = $derived(
		result.status === 'ready'
			? formatClusterLabel(result.cluster, (id) => m.conversation_cluster_group_label({ id }))
			: ''
	);
	const participantCount = $derived(
		result.status === 'ready' && result.cluster.participantCount !== undefined
			? result.cluster.participantCount === 1
				? m.conversation_result_participant_one()
				: m.conversation_result_participant_many({ count: result.cluster.participantCount })
			: null
	);

	function scrollToClusterMap(event: MouseEvent) {
		event.preventDefault();
		const map = document.getElementById(CLUSTER_MAP_ELEMENT_ID);
		if (!map) return;
		const top = map.getBoundingClientRect().top + window.scrollY - 32;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			window.scrollTo(0, top);
			return;
		}
		const scrolling = { y: window.scrollY };
		void animate(scrolling, {
			y: top,
			duration: 900,
			ease: 'inOutQuad',
			onUpdate: () => {
				window.scrollTo(0, scrolling.y);
			}
		});
	}
</script>

<div
	data-slot="cluster-result-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<article
		class="w-full rounded-[28px] border border-border bg-card shadow-[0_18px_45px_#00000014]"
	>
		<div class="flex flex-col gap-5 px-5 pt-[30px] pb-7 sm:px-[34px]">
			<header class="flex flex-col gap-2">
				<p class="text-xs leading-3 font-bold tracking-[0.12em] text-muted-foreground uppercase">
					{m.conversation_result_heading()}
				</p>
				<h2
					class="font-heading text-[26px] leading-[34px] font-semibold tracking-[-0.008em] text-foreground"
				>
					{title ?? m.conversation_result_fit_title()}
				</h2>
				<MarkdownRenderer
					markdown={body ?? m.conversation_result_fit_body()}
					class="text-[15px] leading-6 text-muted-foreground"
				/>
			</header>

			{#if result.status === 'ready'}
				<div class="rounded-[18px] border border-primary/50 bg-accent p-5">
					<div class="flex items-start gap-4">
						<div
							class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
						>
							<UsersIcon class="size-6" />
						</div>
						<div class="min-w-0">
							<p class="text-xs font-bold tracking-[0.1em] text-accent-foreground uppercase">
								{m.conversation_result_group()}
							</p>
							<h3 class="mt-1 text-2xl leading-8 font-normal text-foreground">
								{m.conversation_result_ready_title()}
							</h3>
							<p class="mt-2 text-sm leading-6 text-foreground">
								{m.conversation_result_ready_message({ group: groupLabel })}
							</p>
							<a
								href={`#${CLUSTER_MAP_ELEMENT_ID}`}
								class="mt-4 inline-flex text-sm font-semibold text-primary underline-offset-4 hover:underline"
								onclick={scrollToClusterMap}
							>
								{m.conversation_result_see_graph()}
							</a>
							{#if participantCount}
								<p class="mt-3 text-xs font-medium text-accent-foreground">{participantCount}</p>
							{/if}
						</div>
					</div>
				</div>
			{:else if result.status === 'processing'}
				<div class="flex items-start gap-3 rounded-[16px] bg-muted px-4 py-4" role="status">
					<Loader2Icon class="mt-0.5 size-5 shrink-0 animate-spin text-muted-foreground" />
					<div>
						<p class="text-sm font-semibold">{m.conversation_result_preparing_title()}</p>
						<p class="mt-1 text-sm leading-5 text-muted-foreground">
							{result.message ?? m.conversation_result_preparing_message()}
						</p>
					</div>
				</div>
			{:else if result.status === 'failed'}
				<div class="flex items-start gap-3 rounded-[16px] bg-muted px-4 py-4" role="status">
					<TriangleAlertIcon class="mt-0.5 size-5 shrink-0 text-muted-foreground" />
					<div>
						<p class="text-sm font-semibold">{m.conversation_result_failed_title()}</p>
						<p class="mt-1 text-sm leading-5 text-muted-foreground">
							{m.conversation_result_failed_message()}
						</p>
					</div>
				</div>
			{:else}
				<div class="flex items-start gap-3 rounded-[16px] bg-muted px-4 py-4" role="status">
					<UsersIcon class="mt-0.5 size-5 shrink-0 text-muted-foreground" />
					<div>
						<p class="text-sm font-semibold">{m.conversation_result_unavailable_title()}</p>
						<p class="mt-1 text-sm leading-5 text-muted-foreground">
							{result.message ?? m.conversation_result_unavailable_message()}
						</p>
					</div>
				</div>
			{/if}
		</div>
	</article>

	<VotingActionButton
		action="continue"
		color="green"
		disabled={blocked}
		onclick={() => void oncontinue?.()}
	/>
</div>
