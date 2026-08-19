<script lang="ts">
	import BlobAvatar from '$lib/components/blob-avatar.svelte';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as m from '$lib/paraglide/messages';
	import type { VotingButtonConfiguration } from '$lib/conversation-voting/voting-buttons';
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
		onvote,
		onlanguagechange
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
		onlanguagechange?: ComponentAction<string>;
	} = $props();

	let selectedVote = $state<VoteValue | null>(untrack(() => initialVote));
	let languagePending = $state(false);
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
		if (disabled || pending || languagePending) return;
		selectedVote = value;
		void onvote?.(value);
	}

	async function chooseLanguage(language: string) {
		if (language === selectedLanguage || languagePending) return;
		const previousLanguage = selectedLanguage;
		selectedLanguage = language;
		languagePending = true;
		try {
			await onlanguagechange?.(language);
		} catch {
			selectedLanguage = previousLanguage;
		} finally {
			languagePending = false;
		}
	}
</script>

<div
	data-slot="statement-voting-card"
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<article
		data-statement-card-surface
		class="w-full rounded-[28px] border border-border bg-card shadow-[0_18px_45px_#00000014]"
	>
		<div class="flex flex-col gap-[30px] px-5 py-[30px] sm:px-9">
			<header class="flex items-start justify-between gap-4">
				<div class="flex min-w-0 items-center gap-3">
					{#if avatarUrl}
						<Avatar.Root class="size-10 shrink-0 overflow-hidden rounded-[10px]">
							<Avatar.Image src={avatarUrl} alt="" class="rounded-[10px]" />
						</Avatar.Root>
					{:else}
						<BlobAvatar seed={displayedAttribution} class="size-10 shrink-0 overflow-visible" />
					{/if}
					<p class="min-w-0 truncate text-base leading-[22px] font-normal text-muted-foreground">
						{m.conversation_statement_attribution({ name: displayedAttribution })}
					</p>
				</div>
				{#if liveCount !== undefined && liveCount >= 2}
					<span
						class="flex shrink-0 items-center gap-2 rounded-full bg-success/10 px-2.5 py-[7px] text-xs leading-3 font-medium text-success"
					>
						<span class="size-2 rounded-full bg-success"></span>
						{m.conversation_statement_live({ count: liveCount })}
					</span>
				{/if}
			</header>

			{#key displayedStatement}
				<p
					class="py-1.5 text-2xl leading-[42px] font-normal tracking-[-0.012em] sm:text-[32px]"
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

			<div
				class="flex flex-col gap-[9px]"
				style:view-transition-name={showProgress ? 'conversation-progress-block' : undefined}
			>
				<div
					class={`flex items-center gap-4 text-xs leading-[18px] text-muted-foreground ${translation ? 'justify-between' : 'justify-end'}`}
				>
					{#if translation}
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<button
										{...props}
										type="button"
										class="flex cursor-pointer items-center gap-1 font-medium underline-offset-2 hover:underline disabled:pointer-events-none"
										disabled={disabled || pending || languagePending}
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
										<DropdownMenu.RadioItem
											value={language.language}
											onclick={() => chooseLanguage(language.language)}
										>
											{language.isOriginal
												? m.conversation_statement_original_language({ language: language.label })
												: language.label}
										</DropdownMenu.RadioItem>
									{/each}
								</DropdownMenu.RadioGroup>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					{/if}
					<span>{safeCurrent}/{safeTotal}</span>
				</div>
				{#if showProgress}
					<div
						class="h-1 overflow-hidden rounded-full bg-muted"
						role="progressbar"
						aria-label={m.conversation_statement_progress()}
						aria-valuemin="0"
						aria-valuemax={safeTotal}
						aria-valuenow={safeCurrent}
					>
						<div class="h-full rounded-full bg-primary" style:width={`${progress}%`}></div>
					</div>
				{/if}
			</div>
		</div>
	</article>

	<div
		class="grid w-full grid-cols-2 items-center gap-3 sm:flex sm:w-auto sm:justify-center sm:gap-10"
	>
		<div class="min-w-0 [&>button]:w-full sm:[&>button]:w-auto">
			<VotingActionButton
				action="disagree"
				color="red"
				icon={votingButtons?.icons.disagree}
				label={votingButtonLabels?.disagree}
				variant="outline"
				selected={selectedVote === 'disagree'}
				disabled={disabled || pending || languagePending}
				onclick={() => choose('disagree')}
			/>
		</div>
		<div class="order-3 col-span-2 justify-self-center sm:order-none sm:col-span-1">
			<VotingActionButton
				action="skip"
				color="neutral"
				icon={votingButtons?.icons.skip}
				variant="ghost"
				label={votingButtonLabels?.skip ?? m.conversation_action_pass()}
				selected={selectedVote === 'skip'}
				disabled={disabled || pending || languagePending}
				onclick={() => choose('skip')}
			/>
		</div>
		<div class="min-w-0 [&>button]:w-full sm:[&>button]:w-auto">
			<VotingActionButton
				action="agree"
				color="teal"
				icon={votingButtons?.icons.agree}
				label={votingButtonLabels?.agree}
				variant="outline"
				selected={selectedVote === 'agree'}
				disabled={disabled || pending || languagePending}
				onclick={() => choose('agree')}
			/>
		</div>
	</div>
</div>
