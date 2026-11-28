<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { ConversationVotingShell } from '$lib/components/voting';
	import * as m from '$lib/paraglide/messages';
	import type {
		CardSubmission,
		ConversationVotingState,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';
	import {
		frameMessage,
		parseEmbedFrameFragment,
		parseInitializeEvent,
		type EmbedFrameContext
	} from '$lib/embed/frame-runtime';
	import type { InitializeMessage } from '$lib/embed/messages';
	import { initializeEmbed, refreshEmbed, submitEmbedCard } from './embed.remote';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let embedState = $state<ConversationVotingState | null>(null);
	let context = $state<EmbedFrameContext | null>(null);
	let resumeCredential = $state<string | null>(null);
	let status = $state<'loading' | 'ready' | 'error'>('loading');
	let initializing = false;
	let root: HTMLElement;
	let completedSent = false;

	const locator = untrack(() => ({
		organizationSlug: data.organization.slug,
		conversationSlug: data.conversation.slug,
		embedLocator: data.embedLocator
	}));

	function post(message: Parameters<typeof frameMessage>[2]) {
		if (!context) return;
		window.parent.postMessage(
			frameMessage(context, data.embedLocator, message),
			context.parentOrigin
		);
	}

	function reportError(
		code: 'initialization-invalid' | 'access-unavailable' | 'internal-error',
		recoverable = false
	) {
		post({ kind: 'juno.embed.error', payload: { code, recoverable } });
		status = 'error';
	}

	async function initialize(message: InitializeMessage) {
		if (!context || status === 'ready' || initializing) return;
		initializing = true;
		try {
			const result = await initializeEmbed({
				...locator,
				parentOrigin: context.parentOrigin,
				...message.payload
			});
			resumeCredential = result.resume.credential;
			embedState = result.state;
			status = 'ready';
			post({
				kind: 'juno.embed.resume-issued',
				payload: result.resume
			});
			if (embedState.status === 'completed') notifyCompleted();
		} catch {
			reportError('access-unavailable');
		} finally {
			initializing = false;
		}
	}

	function notifyCompleted() {
		if (completedSent) return;
		completedSent = true;
		post({ kind: 'juno.embed.completed', payload: {} });
	}

	async function submit(submission: CardSubmission): Promise<SubmitConversationCardResult> {
		if (!context || !resumeCredential) throw new Error('Embed is not initialized');
		const result = await submitEmbedCard({
			...locator,
			parentOrigin: context.parentOrigin,
			resumeCredential,
			submission
		});
		if (result.state.status === 'completed') notifyCompleted();
		return result;
	}

	async function refresh() {
		if (!context || !resumeCredential) throw new Error('Embed is not initialized');
		return refreshEmbed({
			...locator,
			parentOrigin: context.parentOrigin,
			resumeCredential
		});
	}

	onMount(() => {
		context = parseEmbedFrameFragment(window.location.hash);
		if (!context || window.parent === window) {
			status = 'error';
			return;
		}
		let resizeFrame = 0;
		const sendHeight = () => {
			resizeFrame = 0;
			const height = Math.max(100, Math.min(10_000, Math.ceil(root.scrollHeight)));
			post({ kind: 'juno.embed.resize', payload: { height } });
		};
		const observer = new ResizeObserver(() => {
			if (!resizeFrame) resizeFrame = requestAnimationFrame(sendHeight);
		});
		observer.observe(root);
		const onMessage = (event: MessageEvent) => {
			if (!context) return;
			const message = parseInitializeEvent(event, window.parent, context, data.embedLocator);
			if (message) void initialize(message);
		};
		window.addEventListener('message', onMessage);
		post({ kind: 'juno.embed.ready', payload: {} });
		return () => {
			window.removeEventListener('message', onMessage);
			observer.disconnect();
			if (resizeFrame) cancelAnimationFrame(resizeFrame);
		};
	});
</script>

<svelte:head>
	<title>{data.conversation.title}</title>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

<div bind:this={root} class="min-h-[240px] bg-background px-4 py-5 text-foreground sm:px-6">
	<main class="mx-auto w-full max-w-[640px]" aria-live="polite">
		<header class="mb-5 border-b pb-4">
			<h1 class="text-xl font-medium tracking-tight">{data.conversation.title}</h1>
		</header>
		{#if status === 'loading'}
			<p class="py-12 text-center text-sm text-muted-foreground">
				{m.conversation_embed_loading()}
			</p>
		{:else if status === 'error' || !embedState}
			<div class="rounded-xl border p-5 text-center" role="alert">
				<p class="font-medium">{m.conversation_embed_unavailable()}</p>
				<a
					class="mt-3 inline-block text-sm underline"
					href={data.canonicalHref}
					target="_blank"
					rel="noopener noreferrer">{m.conversation_embed_open_juno()}</a
				>
			</div>
		{:else}
			<ConversationVotingShell bind:state={embedState} onsubmit={submit} onrefresh={refresh} />
		{/if}
		<footer class="mt-6 border-t pt-3 text-center">
			<a
				class="text-xs text-muted-foreground underline"
				href={data.canonicalHref}
				target="_blank"
				rel="noopener noreferrer">{m.conversation_embed_open_full()}</a
			>
		</footer>
	</main>
</div>
