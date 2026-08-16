<script lang="ts">
	import { ComarkRenderer } from '@comark/svelte';
	import { parse } from 'comark';
	import type { ComarkPlugin, ComarkTree, ComponentManifest, ParseOptions } from 'comark';

	interface Props {
		markdown?: string;
		options?: Exclude<ParseOptions, 'plugins'>;
		plugins?: ComarkPlugin[];
		components?: Record<string, unknown>;
		componentsManifest?: ComponentManifest;
		streaming?: boolean;
		caret?: boolean | { class: string };
		data?: Record<string, unknown>;
		class?: string;
		onParseError?: (error: unknown) => void;
	}

	let {
		markdown = '',
		options = {},
		plugins = [],
		components = {},
		componentsManifest,
		streaming = false,
		caret = false,
		data,
		class: className = '',
		onParseError
	}: Props = $props();

	let parsed = $state<ComarkTree | null>(null);
	let parseFailed = $state(false);
	let requestVersion = 0;
	let failureReported = false;
	const content = $derived(markdown.trim());

	// Comark is an asynchronous imperative parser. Keep only the newest parse result
	// when callers update markdown while an earlier parse is still in flight.
	$effect(() => {
		const currentVersion = ++requestVersion;

		void parse(content, { ...options, plugins: [...plugins] })
			.then((result) => {
				if (currentVersion !== requestVersion) return;
				parsed = result;
				parseFailed = false;
				failureReported = false;
			})
			.catch((error: unknown) => {
				if (currentVersion !== requestVersion) return;
				parsed = null;
				parseFailed = true;
				if (!failureReported) {
					failureReported = true;
					onParseError?.(error);
				}
			});
	});
</script>

<div class={['markdown-renderer', className]}>
	{#if parseFailed}
		<pre data-comark-fallback class:comark-streaming-fallback={streaming}>{markdown}</pre>
	{:else if parsed}
		<ComarkRenderer tree={parsed} {components} {componentsManifest} {streaming} {caret} {data} />
	{/if}
</div>

<style>
	.markdown-renderer {
		line-height: 1.65;
		overflow-wrap: anywhere;
	}

	.markdown-renderer :global(:first-child) {
		margin-top: 0;
	}

	.markdown-renderer :global(:last-child) {
		margin-bottom: 0;
	}

	.markdown-renderer :global(h1),
	.markdown-renderer :global(h2),
	.markdown-renderer :global(h3),
	.markdown-renderer :global(h4) {
		margin: 1.25em 0 0.45em;
		font-weight: 650;
		line-height: 1.25;
	}

	.markdown-renderer :global(h1) {
		font-size: 1.875rem;
	}

	.markdown-renderer :global(h2) {
		font-size: 1.5rem;
	}

	.markdown-renderer :global(h3) {
		font-size: 1.25rem;
	}

	.markdown-renderer :global(h4) {
		font-size: 1.05rem;
	}

	.markdown-renderer :global(p),
	.markdown-renderer :global(ul),
	.markdown-renderer :global(ol),
	.markdown-renderer :global(blockquote),
	.markdown-renderer :global(pre),
	.markdown-renderer :global(table) {
		margin: 0.75em 0;
	}

	.markdown-renderer :global(ul),
	.markdown-renderer :global(ol) {
		padding-left: 1.6rem;
	}

	.markdown-renderer :global(ul) {
		list-style: disc;
	}

	.markdown-renderer :global(ol) {
		list-style: decimal;
	}

	.markdown-renderer :global(blockquote) {
		border-left: 3px solid var(--border);
		padding-left: 0.875rem;
		color: var(--muted-foreground);
	}

	.markdown-renderer :global(a) {
		color: var(--accent-foreground);
		text-decoration: underline;
		text-underline-offset: 0.15em;
	}

	.markdown-renderer :global(code) {
		border-radius: 0.25rem;
		background: var(--muted);
		padding: 0.1em 0.3em;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
		font-size: 0.875em;
	}

	.markdown-renderer :global(pre) {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		background: var(--muted);
		padding: 0.875rem 1rem;
	}

	.markdown-renderer :global(pre code) {
		background: transparent;
		padding: 0;
	}

	.markdown-renderer :global(table) {
		width: 100%;
		border-collapse: collapse;
	}

	.markdown-renderer :global(th),
	.markdown-renderer :global(td) {
		border: 1px solid var(--border);
		padding: 0.5rem 0.625rem;
		text-align: left;
		vertical-align: top;
	}

	.markdown-renderer :global(th) {
		background: var(--muted);
		font-weight: 650;
	}

	.markdown-renderer :global(img) {
		max-width: 100%;
		height: auto;
	}

	.markdown-renderer > pre[data-comark-fallback] {
		margin: 0;
		background: transparent;
		padding: 0;
		font-family: inherit;
		white-space: pre-wrap;
	}
</style>
