<script lang="ts">
	import { onDestroy } from 'svelte';
	import { MarkdownRenderer } from '$lib/components/markdown';
	import ReportAiSummaryTrigger from './report-ai-summary-trigger.svelte';
	import * as m from '$lib/paraglide/messages';

	let {
		url,
		preview,
		loaderMode = 'animate'
	}: {
		url?: string;
		preview?: 'idle' | 'waiting' | 'generating' | 'error';
		loaderMode?: 'animate' | 'start' | 'end';
	} = $props();
	let summary = $state('');
	let status = $state<'idle' | 'loading' | 'complete' | 'error'>('idle');
	const appearance = $derived(
		preview === 'waiting' || preview === 'generating' ? 'loading' : (preview ?? status)
	);
	const waiting = $derived(
		preview === 'waiting' || (appearance === 'loading' && !preview && !summary.trim())
	);
	let errorMessage = $state('');
	let controller: AbortController | null = null;

	onDestroy(() => controller?.abort());

	function describeError(error: unknown) {
		if (error instanceof Error && error.message.trim()) return error.message;
		return m.conversation_report_ai_summary_error();
	}

	function messageFromResponseBody(body: string, statusCode: number) {
		const trimmed = body.trim();
		if (trimmed.startsWith('{')) {
			try {
				const payload = JSON.parse(trimmed) as { message?: unknown };
				if (typeof payload.message === 'string' && payload.message.trim()) {
					return payload.message;
				}
			} catch {
				// Fall through to the raw body or status text.
			}
		}
		if (trimmed && !trimmed.startsWith('<')) return trimmed;
		return `Summary request failed: ${statusCode}`;
	}

	async function loadSummary() {
		if (!url || preview) return;
		controller?.abort();
		controller = new AbortController();
		summary = '';
		errorMessage = '';
		status = 'loading';

		try {
			const response = await fetch(url, { signal: controller.signal });
			if (!response.ok) {
				throw new Error(messageFromResponseBody(await response.text(), response.status));
			}
			if (!response.body) throw new Error('Summary request failed: empty response body');

			const reader = response.body.getReader();
			const decoder = new TextDecoder();
			while (true) {
				const { done, value } = await reader.read();
				if (done) break;
				summary += decoder.decode(value, { stream: true });
			}
			summary += decoder.decode();
			if (!summary.trim()) throw new Error('The provider returned an empty summary.');
			status = 'complete';
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return;
			// Never present a provider-interrupted fragment as a completed summary.
			summary = '';
			errorMessage = describeError(error);
			status = 'error';
		}
	}
</script>

<div class="mt-5 max-w-4xl">
	<ReportAiSummaryTrigger
		loading={appearance === 'loading'}
		{waiting}
		label={appearance === 'error'
			? m.conversation_report_ai_summary_retry()
			: appearance === 'loading'
				? m.conversation_report_ai_summary_loading()
				: m.conversation_report_ai_summary_generate()}
		loadingLabel={m.conversation_report_ai_summary_loading()}
		disabled={appearance === 'loading'}
		{loaderMode}
		onclick={loadSummary}
	/>

	{#if summary}
		<div class="mt-6">
			<MarkdownRenderer
				markdown={summary}
				streaming={appearance === 'loading'}
				caret={appearance === 'loading' ? { class: 'ai-summary-caret' } : false}
				class="text-sm sm:text-base"
			/>
		</div>
	{:else if appearance === 'error'}
		<p class="mt-3 text-sm text-destructive" role="alert">
			{errorMessage || m.conversation_report_ai_summary_error()}
		</p>
	{/if}
</div>

<style>
	:global(.ai-summary-caret) {
		display: inline-block;
		width: 0.125rem;
		height: 1rem;
		margin: 0 0 0.125rem 0.125rem;
		border-radius: 999px;
		background: var(--primary);
		vertical-align: -0.1em;
		animation: ai-summary-caret 1s ease-in-out infinite;
	}

	@keyframes ai-summary-caret {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.ai-summary-caret) {
			animation: none;
		}
	}
</style>
