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
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
	aria-busy={pending}
>
	<article class="w-full rounded-bubble-inner rounded-bl-none bg-card">
		<div class="flex flex-col gap-6 px-5 py-6 sm:px-10 sm:py-9">
			<header class="flex flex-col gap-2">
				<p class="font-serif text-lg text-muted-foreground">
					{m.conversation_result_heading()}
				</p>
				<h2
					class="font-heading text-[1.5rem] leading-[1.2] font-bold tracking-[-0.015em] text-balance text-foreground sm:text-[2rem]"
				>
					{title ?? m.conversation_result_fit_title()}
				</h2>
				<MarkdownRenderer
					markdown={body ?? m.conversation_result_fit_body()}
					class="text-lg leading-relaxed text-foreground"
				/>
			</header>

			{#if result.status === 'ready'}
				<div class="rounded-bubble-inner rounded-tl-none bg-juno-purple-light p-5 sm:p-7">
					<div class="flex items-start gap-4">
						<div
							class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"
						>
							<UsersIcon class="size-6" />
						</div>
						<div class="min-w-0">
							<p class="font-serif text-base text-muted-foreground">
								{m.conversation_result_group()}
							</p>
							<h3 class="mt-1 font-heading text-title font-bold text-foreground">
								{m.conversation_result_ready_title()}
							</h3>
							<p class="mt-2 text-sm leading-6 text-foreground">
								{m.conversation_result_ready_message({ group: groupLabel })}
							</p>
							<a
								href={`#${CLUSTER_MAP_ELEMENT_ID}`}
								class="mt-4 inline-flex text-sm font-semibold text-juno-purple-ink underline-offset-4 hover:underline"
								onclick={scrollToClusterMap}
							>
								{m.conversation_result_see_graph()}
							</a>
							{#if participantCount}
								<p class="mt-3 text-sm font-medium text-muted-foreground">{participantCount}</p>
							{/if}
						</div>
					</div>
				</div>
			{:else if result.status === 'processing'}
				<div class="flex items-start gap-3 rounded-3xl bg-juno-purple-mist px-5 py-4" role="status">
					<Loader2Icon class="mt-0.5 size-5 shrink-0 animate-spin text-muted-foreground" />
					<div>
						<p class="text-sm font-semibold">{m.conversation_result_preparing_title()}</p>
						<p class="mt-1 text-sm leading-5 text-muted-foreground">
							{result.message ?? m.conversation_result_preparing_message()}
						</p>
					</div>
				</div>
			{:else if result.status === 'failed'}
				<div class="flex items-start gap-3 rounded-3xl bg-juno-purple-mist px-5 py-4" role="status">
					<TriangleAlertIcon class="mt-0.5 size-5 shrink-0 text-muted-foreground" />
					<div>
						<p class="text-sm font-semibold">{m.conversation_result_failed_title()}</p>
						<p class="mt-1 text-sm leading-5 text-muted-foreground">
							{m.conversation_result_failed_message()}
						</p>
					</div>
				</div>
			{:else}
				<div class="flex items-start gap-3 rounded-3xl bg-juno-purple-mist px-5 py-4" role="status">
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
