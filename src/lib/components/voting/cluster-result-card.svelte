<script lang="ts">
	import Loader2Icon from '@lucide/svelte/icons/loader-2';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import UsersIcon from '@lucide/svelte/icons/users';
	import type { ParticipantClusterResult } from '$lib/conversation-voting/contracts';
	import VotingActionButton from './voting-action-button.svelte';

	let {
		title,
		body,
		result,
		pending = false,
		disabled = false,
		oncontinue
	}: {
		title: string;
		body?: string;
		result: ParticipantClusterResult;
		pending?: boolean;
		disabled?: boolean;
		oncontinue?: () => void | Promise<void>;
	} = $props();

	const blocked = $derived(pending || disabled);
</script>

<div
	data-slot="cluster-result-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<article
		class="w-full rounded-[28px] border border-[#cfcfcf] bg-background shadow-[0_18px_45px_#00000014]"
	>
		<div class="flex flex-col gap-5 px-5 pt-[30px] pb-7 sm:px-[34px]">
			<header class="flex flex-col gap-2">
				<p class="text-xs leading-3 font-bold tracking-[0.12em] text-muted-foreground uppercase">
					Conversation result
				</p>
				<h2 class="text-[26px] leading-[34px] font-medium tracking-[-0.008em] text-foreground">
					{title}
				</h2>
				{#if body}
					<p class="whitespace-pre-line text-[15px] leading-6 text-muted-foreground">{body}</p>
				{/if}
			</header>

			{#if result.status === 'ready'}
				<div class="rounded-[18px] border border-[#ead36a] bg-[#fffbe8] p-5">
					<div class="flex items-start gap-4">
						<div
							class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f2cb05] text-black"
						>
							<UsersIcon class="size-6" />
						</div>
						<div class="min-w-0">
							<p class="text-xs font-bold tracking-[0.1em] text-[#655400] uppercase">
								Your opinion group
							</p>
							<h3 class="mt-1 text-2xl leading-8 font-semibold text-foreground">
								{result.cluster.label}
							</h3>
							{#if result.cluster.summary}
								<p class="mt-2 text-sm leading-6 text-[#4f4930]">{result.cluster.summary}</p>
							{/if}
							{#if result.cluster.participantCount !== undefined}
								<p class="mt-3 text-xs font-medium text-[#655400]">
									{result.cluster.participantCount}
									{result.cluster.participantCount === 1 ? 'participant is' : 'participants are'}
									currently in this group
								</p>
							{/if}
						</div>
					</div>
				</div>
			{:else if result.status === 'processing'}
				<div class="flex items-start gap-3 rounded-[16px] bg-muted px-4 py-4" role="status">
					<Loader2Icon class="mt-0.5 size-5 shrink-0 animate-spin text-muted-foreground" />
					<div>
						<p class="text-sm font-semibold">We’re preparing your result</p>
						<p class="mt-1 text-sm leading-5 text-muted-foreground">
							{result.message ?? 'Your opinion group will appear here when processing finishes.'}
						</p>
					</div>
				</div>
			{:else if result.status === 'failed'}
				<div class="flex items-start gap-3 rounded-[16px] bg-muted px-4 py-4" role="status">
					<TriangleAlertIcon class="mt-0.5 size-5 shrink-0 text-muted-foreground" />
					<div>
						<p class="text-sm font-semibold">Your result is not available right now</p>
						<p class="mt-1 text-sm leading-5 text-muted-foreground">{result.message}</p>
					</div>
				</div>
			{:else}
				<div class="flex items-start gap-3 rounded-[16px] bg-muted px-4 py-4" role="status">
					<UsersIcon class="mt-0.5 size-5 shrink-0 text-muted-foreground" />
					<div>
						<p class="text-sm font-semibold">No group result yet</p>
						<p class="mt-1 text-sm leading-5 text-muted-foreground">
							{result.message ?? 'There is not enough information to show your opinion group yet.'}
						</p>
					</div>
				</div>
			{/if}
		</div>
	</article>

	<VotingActionButton action="continue" disabled={blocked} onclick={() => void oncontinue?.()} />
</div>
