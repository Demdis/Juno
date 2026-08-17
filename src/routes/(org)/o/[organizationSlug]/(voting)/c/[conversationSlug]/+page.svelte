<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { getLocale, isLocale, setLocale } from '$lib/paraglide/runtime';
	import * as m from '$lib/paraglide/messages';
	import ButterflyFlight from '$lib/components/butterfly-flight.svelte';
	import HillsBackground from '$lib/components/hills-background.svelte';
	import { MarkdownRenderer } from '$lib/components/markdown';
	import { resolveConversationSurfaceContent } from '$lib/conversation-surface-content';
	import {
		ConversationVotingShell,
		ParticipantStatementComposer,
		VotingLanguageSelector
	} from '$lib/components/voting';
	import type {
		CardSubmission,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';
	import { applyConversationLiveSnapshot } from '$lib/conversation-voting/live-state';
	import {
		getConversationLiveState,
		getConversationVotingState,
		setConversationLanguagePreference,
		submitConversationCard,
		submitParticipantStatement
	} from './conversation.remote';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let conversationState = $state(untrack(() => data.state));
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
	const liveStateQuery = getConversationLiveState(locator);
	const votingStateQuery = getConversationVotingState(locator);
	let liveRefreshPending = false;
	let butterflyFlight: { moveTo: (anchor: string) => boolean };
	let butterflyIntentTimer: number | undefined;
	const butterflyIntentDelayMs = 5_000;

	function cancelButterflyIntent() {
		if (butterflyIntentTimer !== undefined) window.clearTimeout(butterflyIntentTimer);
		butterflyIntentTimer = undefined;
	}

	function scheduleButterflyMove(anchor: string) {
		cancelButterflyIntent();
		butterflyIntentTimer = window.setTimeout(() => {
			butterflyIntentTimer = undefined;
			butterflyFlight.moveTo(anchor);
		}, butterflyIntentDelayMs);
	}

	function handleButterflyIntent(event: FocusEvent | PointerEvent) {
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

	async function refreshLiveState() {
		if (document.visibilityState !== 'visible' || liveRefreshPending) return;
		liveRefreshPending = true;
		try {
			await liveStateQuery.refresh();
			if (liveStateQuery.ready) {
				conversationState = applyConversationLiveSnapshot(
					conversationState,
					liveStateQuery.current
				);
			}
		} catch {
			// A later poll or card submission will recover the non-critical live projection.
		} finally {
			liveRefreshPending = false;
		}
	}

	onMount(() => {
		if (isLocale(data.uiLanguage) && getLocale() !== data.uiLanguage) {
			void setLocale(data.uiLanguage);
			return;
		}

		const interval = window.setInterval(() => void refreshLiveState(), 15_000);
		const handleVisibilityChange = () => {
			if (document.visibilityState === 'visible') void refreshLiveState();
		};
		document.addEventListener('visibilitychange', handleVisibilityChange);
		return () => {
			window.clearInterval(interval);
			document.removeEventListener('visibilitychange', handleVisibilityChange);
			cancelButterflyIntent();
		};
	});

	async function refreshConversationState() {
		await votingStateQuery.refresh();
		if (!votingStateQuery.ready) throw new Error('Conversation state is not available');
		return votingStateQuery.current;
	}

	async function saveLanguagePreference(language: string) {
		const result = await setConversationLanguagePreference({ ...locator, language });
		selectedLanguage = result.language;
		if (isLocale(result.language) && getLocale() !== result.language) {
			await setLocale(result.language);
		} else {
			conversationState = await refreshConversationState();
		}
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
	<ButterflyFlight
		bind:this={butterflyFlight}
		selector="[data-butterfly-anchor='active-voting-card'], [data-butterfly-anchor='participant-statement-input']"
		size={68}
		entry={{ from: 'random', delayMs: 2200 }}
		interactive
		actionLabel={m.conversation_action_butterfly_flutter()}
	/>
	<HillsBackground />
	<main
		class="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-6 pb-[clamp(240px,28vw,440px)] sm:px-8 sm:pt-16"
	>
		{#if data.conversation.languages.length > 1}
			<div
				class="mb-6 flex w-full justify-end lg:fixed lg:top-6 lg:right-6 lg:z-40 lg:mb-0 lg:w-auto"
			>
				<VotingLanguageSelector
					languages={data.conversation.languages}
					currentLanguage={selectedLanguage}
					onchange={saveLanguagePreference}
				/>
			</div>
		{/if}

		<div class="mb-8 w-full max-w-[600px] text-center">
			<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">{data.conversation.title}</h1>
		</div>

		{#if votingContent.headerMarkdown}
			<div class="mb-8 w-full max-w-[600px] rounded-xl border bg-background p-5 shadow-sm">
				<MarkdownRenderer markdown={votingContent.headerMarkdown} />
			</div>
		{/if}

		<ConversationVotingShell
			bind:state={conversationState}
			onsubmit={submit}
			onrefresh={refreshConversationState}
			onlanguagechange={saveLanguagePreference}
		/>

		{#if data.conversation.participantStatementsEnabled && (conversationState.status === 'active' || conversationState.status === 'completed')}
			<div class="mt-8 flex w-full justify-center">
				<div class="w-full max-w-[600px]">
					<ParticipantStatementComposer onsubmit={submitStatement} />
				</div>
			</div>
		{/if}

		{#if votingContent.footerMarkdown}
			<footer class="mt-8 w-full max-w-[600px] border-t pt-6 text-sm text-muted-foreground">
				<MarkdownRenderer markdown={votingContent.footerMarkdown} />
			</footer>
		{/if}
	</main>
</div>
