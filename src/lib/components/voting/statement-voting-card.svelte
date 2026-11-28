<script lang="ts">
	import * as Avatar from '$lib/components/ui/avatar';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as m from '$lib/paraglide/messages';
	import type { VotingButtonConfiguration } from '$lib/conversation-voting/voting-buttons';
	import { Bubble } from '$lib/components/brand';
	import { untrack } from 'svelte';
	import { typeStatementCharacters } from './animations';
	import VotingActionButton from './voting-action-button.svelte';
	import type { ComponentAction, VoteValue } from './types';

	let {
		statement,
		attribution,
		avatarUrl,
		translation,
		liveCount,
		showProgress = true,
		current,
		total,
		initialVote = null,
		pending = false,
		disabled = false,
		votingButtons,
		onvote
	}: {
		statement: string;
		attribution: string;
		avatarUrl?: string;
		translation?: {
			displayedLanguage: string;
			originalLanguage: string;
			languages: Array<{ language: string; label: string; text: string; isOriginal?: boolean }>;
		};
		liveCount?: number;
		showProgress?: boolean;
		current: number;
		total: number;
		initialVote?: VoteValue | null;
		pending?: boolean;
		disabled?: boolean;
		votingButtons?: VotingButtonConfiguration & { defaultLanguage: string };
		onvote?: ComponentAction<VoteValue>;
	} = $props();

	let selectedVote = $state<VoteValue | null>(untrack(() => initialVote));
	let selectedLanguage = $state(untrack(() => translation?.displayedLanguage ?? ''));
	const selectedTranslation = $derived(
		translation?.languages.find((option) => option.language === selectedLanguage)
	);
	const displayedStatement = $derived(selectedTranslation?.text ?? statement);
	const votingButtonLanguage = $derived(
		selectedLanguage || votingButtons?.defaultLanguage || translation?.originalLanguage || ''
	);
	const votingButtonLabels = $derived(votingButtons?.translations[votingButtonLanguage]);
	const displayedAttribution = $derived(
		attribution || m.conversation_statement_community_participant()
	);
	const languageControlLabel = $derived(
		selectedLanguage === translation?.originalLanguage
			? m.conversation_statement_original_toggle()
			: m.conversation_statement_translated_toggle()
	);
	const safeTotal = $derived(Math.max(total, 0));
	const safeCurrent = $derived(Math.min(Math.max(current, 0), safeTotal));
	const progress = $derived(safeTotal === 0 ? 0 : (safeCurrent / safeTotal) * 100);
	const statementWords = $derived(displayedStatement.trim().split(/\s+/));

	function choose(value: VoteValue) {
		if (disabled || pending) return;
		selectedVote = value;
		void onvote?.(value);
	}
</script>

<Bubble
	sharp="bottom-left"
	data-slot="statement-voting-card"
	class="flex w-full flex-col gap-3 bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
	aria-busy={pending}
>
	<Bubble
		as="article"
		inner
		sharp="bottom-left"
		data-statement-card-surface
		class="flex min-h-64 flex-col gap-6 bg-card px-5 py-6 sm:min-h-72 sm:px-10 sm:py-9"
	>
		<header class="flex items-start justify-between gap-4">
			<div class="flex min-w-0 items-center gap-3">
				{#if avatarUrl}
					<Avatar.Root class="size-10 shrink-0 overflow-hidden rounded-[10px]">
						<Avatar.Image src={avatarUrl} alt="" class="rounded-[10px]" />
					</Avatar.Root>
				{/if}
				<p class="min-w-0 truncate font-serif text-lg text-muted-foreground">
					{m.conversation_statement_attribution({ name: displayedAttribution })}
				</p>
			</div>
			{#if liveCount !== undefined && liveCount >= 2}
				<span
					class="flex shrink-0 items-center gap-2 rounded-full bg-vote-agree px-3 py-1.5 text-xs font-semibold"
				>
					<span class="size-2 rounded-full bg-success"></span>
					{m.conversation_statement_live({ count: liveCount })}
				</span>
			{/if}
		</header>

		{#key displayedStatement}
			<p
				class="font-heading text-[1.625rem] leading-[1.15] font-bold tracking-[-0.015em] text-balance sm:text-headline"
				use:typeStatementCharacters
			>
				{#each statementWords as word, wordIndex (wordIndex)}
					<span class="inline-block whitespace-nowrap">
						{#each Array.from(word) as character, characterIndex (`${wordIndex}-${characterIndex}`)}
							<span data-statement-character>{character}</span>
						{/each}
					</span>{wordIndex < statementWords.length - 1 ? ' ' : ''}
				{/each}
			</p>
		{/key}

		{#if translation || showProgress}
			<div
				class="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground {translation
					? 'justify-between'
					: 'justify-end'}"
				style:view-transition-name={showProgress ? 'conversation-progress-block' : undefined}
			>
				{#if translation}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									class="flex cursor-pointer items-center gap-1 font-medium text-juno-purple-ink underline-offset-2 hover:underline disabled:pointer-events-none"
									disabled={disabled || pending}
								>
									{languageControlLabel}
								</button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="start" class="min-w-48">
							<DropdownMenu.Label>{m.conversation_statement_language()}</DropdownMenu.Label>
							<DropdownMenu.Separator />
							<DropdownMenu.RadioGroup bind:value={selectedLanguage}>
								{#each translation.languages as language (language.language)}
									<DropdownMenu.RadioItem value={language.language}>
										{language.isOriginal
											? m.conversation_statement_original_language({ language: language.label })
											: language.label}
									</DropdownMenu.RadioItem>
								{/each}
							</DropdownMenu.RadioGroup>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{/if}
				{#if showProgress}
					<div class="flex items-center gap-4">
						<span>{safeCurrent} of {safeTotal} voted</span>
						<div
							class="h-3 w-28 overflow-hidden rounded-full bg-juno-purple-light sm:w-56"
							role="progressbar"
							aria-label={m.conversation_statement_progress()}
							aria-valuemin="0"
							aria-valuemax={safeTotal}
							aria-valuenow={safeCurrent}
						>
							<div
								class="h-full min-w-3 rounded-full bg-juno-purple transition-[width] duration-300 ease-standard"
								style:width={`${progress}%`}
							></div>
						</div>
					</div>
				{/if}
			</div>
		{/if}
	</Bubble>

	<div class="grid grid-cols-3 gap-2 sm:gap-4 [&_button]:w-full [&_button]:px-2 sm:[&_button]:px-6">
		<VotingActionButton
			action="agree"
			color="agree"
			icon={votingButtons?.icons.agree}
			label={votingButtonLabels?.agree}
			selected={selectedVote === 'agree'}
			disabled={disabled || pending}
			onclick={() => choose('agree')}
		/>
		<VotingActionButton
			action="skip"
			color="pass"
			variant="outline"
			icon={votingButtons?.icons.skip}
			label={votingButtonLabels?.skip ?? m.conversation_action_pass()}
			selected={selectedVote === 'skip'}
			disabled={disabled || pending}
			onclick={() => choose('skip')}
		/>
		<VotingActionButton
			action="disagree"
			color="disagree"
			icon={votingButtons?.icons.disagree}
			label={votingButtonLabels?.disagree}
			selected={selectedVote === 'disagree'}
			disabled={disabled || pending}
			onclick={() => choose('disagree')}
		/>
	</div>
</Bubble>
