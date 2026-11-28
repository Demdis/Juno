<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { maintainLiveQuery } from '$lib/live-query/maintain.svelte';
	import { getLocale, isLocale, setLocale } from '$lib/paraglide/runtime';
	import * as m from '$lib/paraglide/messages';
	import ButterflyFlight from '$lib/components/butterfly-flight.svelte';
	import { Bubble, HeroPattern, JunoLogo, SiteFooter } from '$lib/components/brand';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import OverlayScrollbar from '$lib/components/overlay-scrollbar.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { MarkdownRenderer } from '$lib/components/markdown';
	import { resolveConversationSurfaceContent } from '$lib/conversation-surface-content';
	import {
		ClusterMap,
		ClusterStatementResults,
		ConversationVotingShell,
		ParticipantStatementComposer,
		VotingLanguageSelector
	} from '$lib/components/voting';
	import type {
		CardSubmission,
		ConversationClusterMap,
		ConversationClusterStatementResults,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';
	import {
		applyConversationLiveSnapshot,
		shouldRefreshForEligibilityChange
	} from '$lib/conversation-voting/live-state';
	import {
		getConversationEligibilityUpdates,
		getConversationLiveState,
		getConversationVotingState,
		setConversationLanguagePreference,
		submitConversationCard,
		submitParticipantStatement
	} from './conversation.remote';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let conversationState = $state(untrack(() => data.state));
	let clusterMap = $state<ConversationClusterMap | null>(untrack(() => data.clusterMap));
	let clusterStatementResults = $state<ConversationClusterStatementResults | null>(
		untrack(() => data.clusterStatementResults)
	);
	let selectedLanguage = $state(untrack(() => data.uiLanguage));
	const votingContent = $derived(
		resolveConversationSurfaceContent(
			data.conversation.votingContent,
			selectedLanguage,
			data.conversation.defaultLanguage
		)
	);
	const locator = untrack(() => ({
		organizationSlug: data.organization.slug,
		conversationSlug: data.conversation.slug
	}));
	const votingStateQuery = getConversationVotingState(locator);
	const liveStateQuery = getConversationLiveState(locator);
	const eligibilityUpdates = getConversationEligibilityUpdates(locator);
	maintainLiveQuery(liveStateQuery);
	maintainLiveQuery(eligibilityUpdates);
	let handledEligibilityToken = $state('');
	let eligibilityRefreshToken = $state('');
	let eligibilityRetryToken = $state('');
	let eligibilityRetryTimer: number | undefined;
	let eligibilityRetryAttempt = 0;
	let butterflyFlight = $state<{ moveTo: (anchor: string) => boolean }>();
	let butterflyIntentTimer: number | undefined;
	const butterflyIntentDelayMs = 5_000;
	const butterflyEnabled = $derived(data.conversation.butterflyEnabled);

	function cancelButterflyIntent() {
		if (butterflyIntentTimer !== undefined) window.clearTimeout(butterflyIntentTimer);
		butterflyIntentTimer = undefined;
	}

	function cancelEligibilityRetry() {
		if (eligibilityRetryTimer !== undefined) window.clearTimeout(eligibilityRetryTimer);
		eligibilityRetryTimer = undefined;
		eligibilityRetryToken = '';
	}

	function scheduleButterflyMove(anchor: string) {
		cancelButterflyIntent();
		butterflyIntentTimer = window.setTimeout(() => {
			butterflyIntentTimer = undefined;
			butterflyFlight?.moveTo(anchor);
		}, butterflyIntentDelayMs);
	}

	function handleButterflyIntent(event: FocusEvent | PointerEvent) {
		if (!butterflyEnabled) return;
		if (!(event.target instanceof Element)) return;
		if (event.target.closest('[data-butterfly-statement-input]')) {
			scheduleButterflyMove('participant-statement-input');
			return;
		}
		if (event.target.closest("[data-butterfly-anchor='active-voting-card']")) {
			scheduleButterflyMove('active-voting-card');
			return;
		}
		cancelButterflyIntent();
	}

	function reloadWithLocale(language: string) {
		if (!isLocale(language) || getLocale() === language) return false;
		void setLocale(language);
		return true;
	}

	$effect(() => {
		if (!liveStateQuery.ready) return;
		const snapshot = liveStateQuery.current;
		conversationState = applyConversationLiveSnapshot(
			untrack(() => conversationState),
			snapshot
		);
		clusterMap = snapshot.clusterMap;
		clusterStatementResults = snapshot.clusterStatementResults;
	});

	$effect(() => {
		if (!eligibilityUpdates.ready) return;
		const token = eligibilityUpdates.current;
		if (
			token === handledEligibilityToken ||
			token === eligibilityRefreshToken ||
			token === eligibilityRetryToken
		)
			return;
		// Keep an unhandled token while voting is active. If a concurrent final vote returns
		// completed, this effect runs again and reconciles against the newly eligible statement.
		if (!shouldRefreshForEligibilityChange(conversationState)) return;
		void refreshCompletedVotingState(token);
	});

	onMount(() => {
		reloadWithLocale(data.uiLanguage);
		return () => {
			cancelButterflyIntent();
			cancelEligibilityRetry();
		};
	});

	async function refreshConversationState() {
		await votingStateQuery.refresh();
		if (!votingStateQuery.ready) throw new Error('Conversation state is not available');
		return votingStateQuery.current;
	}

	async function refreshCompletedVotingState(token: string) {
		if (
			eligibilityRefreshToken ||
			!eligibilityUpdates.ready ||
			eligibilityUpdates.current !== token ||
			!shouldRefreshForEligibilityChange(untrack(() => conversationState))
		)
			return;
		cancelEligibilityRetry();
		eligibilityRefreshToken = token;
		try {
			const next = await refreshConversationState();
			if (untrack(() => conversationState.status) === 'completed') conversationState = next;
			handledEligibilityToken = token;
			eligibilityRetryAttempt = 0;
		} catch {
			if (
				eligibilityUpdates.ready &&
				eligibilityUpdates.current === token &&
				shouldRefreshForEligibilityChange(untrack(() => conversationState))
			) {
				const delay = Math.min(1_000 * 2 ** eligibilityRetryAttempt, 30_000);
				eligibilityRetryAttempt += 1;
				eligibilityRetryToken = token;
				eligibilityRetryTimer = window.setTimeout(() => {
					eligibilityRetryTimer = undefined;
					eligibilityRetryToken = '';
					void refreshCompletedVotingState(token);
				}, delay);
			}
		} finally {
			eligibilityRefreshToken = '';
		}
	}

	async function saveLanguagePreference(language: string) {
		const result = await setConversationLanguagePreference({ ...locator, language });
		// Reload even when Paraglide already has this locale: the server must also
		// render the newly selected conversation-content language.
		if (!reloadWithLocale(result.language)) window.location.reload();
	}

	async function submit(submission: CardSubmission): Promise<SubmitConversationCardResult> {
		return submitConversationCard({
			organizationSlug: data.organization.slug,
			conversationSlug: data.conversation.slug,
			...submission
		});
	}

	async function submitStatement(body: string) {
		await submitParticipantStatement({ ...locator, body });
	}
</script>

<svelte:head>
	<title>{data.conversation.title} · {data.organization.name}</title>
</svelte:head>

<svelte:window onfocusin={handleButterflyIntent} onpointerdown={handleButterflyIntent} />

<div class="relative isolate flex min-h-screen flex-col bg-background text-foreground">
	<OverlayScrollbar />
	{#if butterflyEnabled}
		<ButterflyFlight
			bind:this={butterflyFlight}
			selector="[data-butterfly-anchor='active-voting-card'], [data-butterfly-anchor='participant-statement-input']"
			size={58}
			entry={{ from: 'random', delayMs: 2200 }}
			interactive
			actionLabel={m.conversation_action_butterfly_flutter()}
		/>
	{/if}

	<header
		class="mx-auto flex w-full max-w-[1000px] items-center justify-between gap-4 px-4 py-5 sm:px-6 sm:py-8"
	>
		<JunoLogo class="h-9 sm:h-11" />
		{#if data.conversation.languages.length > 1 || data.administrationHref || data.feedbackEnabled}
			<VotingLanguageSelector
				languages={data.conversation.languages}
				currentLanguage={selectedLanguage}
				administrationHref={data.administrationHref}
				feedbackEnabled={data.feedbackEnabled}
				onchange={saveLanguagePreference}
			/>
		{/if}
	</header>

	<main
		class="relative z-10 mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-12 px-4 pb-16 sm:gap-16 sm:px-6"
	>
		<section class="grid gap-x-16 gap-y-6 pt-4 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_15rem] lg:pt-12">
			<div class="flex flex-col gap-6 sm:gap-8">
				{#if data.conversation.coverImage}
					<img
						src={data.conversation.coverImage}
						alt=""
						class="aspect-[16/9] w-full rounded-bubble rounded-bl-none object-cover"
					/>
				{/if}
				<h1 class="text-display font-bold text-balance">{data.conversation.title}</h1>
				{#if votingContent.headerMarkdown}
					<div class="max-w-2xl text-lead">
						<MarkdownRenderer markdown={votingContent.headerMarkdown} />
					</div>
				{/if}
				<ul class="hidden flex-wrap gap-3 text-base font-semibold sm:flex">
					{#if conversationState.progress.available > 0}
						<li class="rounded-full bg-juno-purple-light px-4 py-2">
							{m.conversation_voting_page_statements_available({
								count: conversationState.progress.available
							})}
						</li>
					{/if}
					{#if data.conversation.authenticationRequired}
						<li class="rounded-full bg-juno-purple-light px-4 py-2">
							{m.conversation_voting_page_sign_in_required()}
						</li>
					{/if}
					{#if data.conversation.languages.length > 1}
						<li>
							<Tooltip.Provider delayDuration={0}>
								<Tooltip.Root>
									<Tooltip.Trigger
										class="cursor-default rounded-full bg-juno-purple-light px-4 py-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
									>
										{m.conversation_voting_page_languages({
											count: data.conversation.languages.length
										})}
									</Tooltip.Trigger>
									<Tooltip.Content class="text-sm">
										{new Intl.ListFormat(selectedLanguage, { type: 'conjunction' }).format(
											data.conversation.languages.map((language) => language.label)
										)}
									</Tooltip.Content>
								</Tooltip.Root>
							</Tooltip.Provider>
						</li>
					{/if}
				</ul>
			</div>
			<!-- The pattern shows as many whole rows as fit beside the text, and at least two (15rem). -->
			<div class="relative hidden min-h-60 lg:block">
				<HeroPattern seed={data.heroPatternSeed} class="absolute inset-y-0 right-0" />
			</div>
			<a
				href="#vote"
				class="hidden justify-self-center rounded-full sm:block p-2 text-juno-purple transition-transform outline-none hover:translate-y-1 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none lg:col-span-2"
				aria-label={m.conversation_voting_page_go_to_voting()}
			>
				<ChevronDownIcon class="size-12" strokeWidth={2.5} />
			</a>
		</section>

		<section id="vote" class="flex scroll-mt-6 flex-col gap-6">
			<h2 class="text-headline font-bold">{m.conversation_voting_page_vote_heading()}</h2>
			{#key selectedLanguage}
				<ConversationVotingShell
					bind:state={conversationState}
					onsubmit={submit}
					onrefresh={refreshConversationState}
				/>

				{#if data.conversation.participantStatementsEnabled && (conversationState.status === 'active' || conversationState.status === 'completed')}
					<Bubble sharp="top-right" class="bg-card px-5 py-6 sm:px-10 sm:py-8">
						<ParticipantStatementComposer onsubmit={submitStatement} />
					</Bubble>
				{/if}
			{/key}
		</section>

		{#if clusterMap}
			<div class="flex w-full justify-center">
				<ClusterMap
					framed
					clusters={clusterMap.clusters}
					points={clusterMap.points}
					me={clusterMap.me}
				/>
			</div>
		{/if}

		{#if clusterStatementResults}
			<div class="flex w-full justify-center">
				<ClusterStatementResults
					results={clusterStatementResults}
					clusters={clusterMap?.clusters ?? clusterStatementResults.clusters}
					{selectedLanguage}
					report={data.conversation.publicReportAvailable
						? {
								organizationSlug: data.organization.slug,
								conversationSlug: data.conversation.slug
							}
						: null}
					myClusterId={clusterMap?.me?.clusterId ?? null}
					layout="list"
				/>
			</div>
		{/if}
	</main>

	<SiteFooter>
		{#if votingContent.footerMarkdown}
			<MarkdownRenderer markdown={votingContent.footerMarkdown} />
		{/if}
	</SiteFooter>
</div>
