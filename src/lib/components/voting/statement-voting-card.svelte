<script lang="ts">
	import { untrack } from 'svelte';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction, VoteValue } from './types';

	let {
		statement,
		attribution,
		metadata = 'Participant statement',
		avatarUrl,
		liveCount,
		current,
		total,
		translated = false,
		initialVote = null,
		pending = false,
		disabled = false,
		onvote,
		ontranslationtoggle
	}: {
		statement: string;
		attribution: string;
		metadata?: string;
		avatarUrl?: string;
		liveCount?: number;
		current: number;
		total: number;
		translated?: boolean;
		initialVote?: VoteValue | null;
		pending?: boolean;
		disabled?: boolean;
		onvote?: ComponentAction<VoteValue>;
		ontranslationtoggle?: ComponentAction<boolean>;
	} = $props();

	let selectedVote = $state<VoteValue | null>(untrack(() => initialVote));
	const safeTotal = $derived(Math.max(total, 0));
	const safeCurrent = $derived(Math.min(Math.max(current, 0), safeTotal));
	const progress = $derived(safeTotal === 0 ? 0 : (safeCurrent / safeTotal) * 100);

	function choose(value: VoteValue) {
		if (disabled || pending) return;
		selectedVote = value;
		void onvote?.(value);
	}
</script>

<div
	data-slot="statement-voting-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<article
		class="w-full rounded-[28px] border border-[#cfcfcf] bg-background shadow-[0_18px_45px_#00000014]"
	>
		<div class="flex flex-col gap-[30px] px-5 py-[30px] sm:px-9">
			<header class="flex items-start justify-between gap-4">
				<div class="flex min-w-0 items-center gap-3">
					{#if avatarUrl}
						<img
							src={avatarUrl}
							alt=""
							class="size-10 shrink-0 rounded-[10px] object-cover"
						/>
					{/if}
					<div class="min-w-0">
						<p class="truncate text-base leading-[22px] font-bold">{attribution} thinks that…</p>
						<p class="truncate text-xs leading-[18px] text-muted-foreground">
							{metadata}{translated ? ' · translated' : ''}
						</p>
					</div>
				</div>
				{#if liveCount !== undefined}
					<span
						class="flex shrink-0 items-center gap-2 rounded-full bg-[#f2f7f1] px-2.5 py-[7px] text-xs leading-3 font-medium text-[#487843]"
					>
						<span class="size-2 rounded-full bg-[#65b85c]"></span>
						{liveCount} live
					</span>
				{/if}
			</header>

			<p class="py-1.5 text-2xl leading-[42px] font-medium tracking-[-0.012em] sm:text-[32px]">
				{statement}
			</p>

			<div class="flex flex-col gap-[9px]">
				<div
					class="flex items-center justify-between gap-4 text-xs leading-[18px] text-muted-foreground"
				>
					{#if translated}
						<button
							type="button"
							class="font-medium underline-offset-2 hover:underline disabled:pointer-events-none"
							disabled={disabled || pending}
							onclick={() => void ontranslationtoggle?.(false)}
						>
							Translated (Show original)
						</button>
					{:else}
						<span>{metadata}</span>
					{/if}
					<span>{safeCurrent} of {safeTotal}</span>
				</div>
				<div
					class="h-1 overflow-hidden rounded-full bg-[#e7e7e7]"
					role="progressbar"
					aria-label="Conversation progress"
					aria-valuemin="0"
					aria-valuemax={safeTotal}
					aria-valuenow={safeCurrent}
				>
					<div class="h-full rounded-full bg-[#f2cb05]" style:width={`${progress}%`}></div>
				</div>
			</div>
		</div>
	</article>

	<div class="flex flex-wrap items-center justify-center gap-3 sm:gap-10">
		<VotingActionButton
			action="disagree"
			selected={selectedVote === 'disagree'}
			disabled={disabled || pending}
			onclick={() => choose('disagree')}
		/>
		<VotingActionButton
			action="skip"
			label="Pass"
			selected={selectedVote === 'skip'}
			disabled={disabled || pending}
			onclick={() => choose('skip')}
		/>
		<VotingActionButton
			action="agree"
			selected={selectedVote === 'agree'}
			disabled={disabled || pending}
			onclick={() => choose('agree')}
		/>
	</div>
</div>
