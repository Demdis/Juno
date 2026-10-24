<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { maintainLiveQuery } from '$lib/live-query/maintain.svelte';
	import { getLocale, isLocale, setLocale } from '$lib/paraglide/runtime';
	import * as m from '$lib/paraglide/messages';
	import ButterflyFlight from '$lib/components/butterfly-flight.svelte';
	import HillsBackground from '$lib/components/hills-background.svelte';
	import OverlayScrollbar from '$lib/components/overlay-scrollbar.svelte';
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

<div class="relative isolate min-h-screen bg-background text-foreground">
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
	<HillsBackground />
	<main
		class="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-6 pb-[clamp(240px,28vw,440px)] sm:px-8 sm:pt-16"
	>
		{#if data.conversation.languages.length > 1 || data.administrationHref}
			<div
				class="mb-6 flex w-full justify-end lg:fixed lg:top-6 lg:right-6 lg:z-40 lg:mb-0 lg:w-auto"
			>
				<VotingLanguageSelector
					languages={data.conversation.languages}
					currentLanguage={selectedLanguage}
					administrationHref={data.administrationHref}
					onchange={saveLanguagePreference}
				/>
			</div>
		{/if}

		<div class="mb-8 w-full max-w-[640px]">
			{#if data.conversation.coverImage}
				<img
					src={data.conversation.coverImage}
					alt=""
					class="mb-6 aspect-[16/9] w-full rounded-2xl object-cover"
				/>
			{/if}
			<h1 class="text-3xl font-normal tracking-tight sm:text-4xl">{data.conversation.title}</h1>
			{#if votingContent.headerMarkdown}
				<div class="mt-4">
					<MarkdownRenderer markdown={votingContent.headerMarkdown} />
				</div>
			{/if}
		</div>

		{#key selectedLanguage}
			<ConversationVotingShell
				bind:state={conversationState}
				onsubmit={submit}
				onrefresh={refreshConversationState}
			/>

			{#if data.conversation.participantStatementsEnabled && (conversationState.status === 'active' || conversationState.status === 'completed')}
				<div class="mt-8 flex w-full justify-center">
					<div class="w-full max-w-[600px]">
						<ParticipantStatementComposer onsubmit={submitStatement} />
					</div>
				</div>
			{/if}
		{/key}

		{#if clusterMap}
			<div class="mt-8 flex w-full justify-center">
				<ClusterMap clusters={clusterMap.clusters} points={clusterMap.points} me={clusterMap.me} />
			</div>
		{/if}

		{#if clusterStatementResults}
			<div class="mt-8 flex w-full justify-center">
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
				/>
			</div>
		{/if}

		{#if votingContent.footerMarkdown}
			<footer class="mt-8 w-full max-w-[600px] border-t pt-6 text-sm text-muted-foreground">
				<MarkdownRenderer markdown={votingContent.footerMarkdown} />
			</footer>
		{/if}
	</main>
</div>
