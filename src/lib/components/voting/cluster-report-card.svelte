<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		withConversationProvenance,
		type ConversationProvenance
	} from '$lib/conversation-provenance';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import * as m from '$lib/paraglide/messages';

	let {
		organizationSlug,
		conversationSlug,
		provenance,
		accent = 'var(--color-primary)',
		variant = 'card'
	}: {
		organizationSlug: string;
		conversationSlug: string;
		provenance?: ConversationProvenance;
		accent?: string;
		/** `banner` is the full-width purple bubble under the voting page's opinion groups. */
		variant?: 'card' | 'banner';
	} = $props();
	const href = $derived(
		withConversationProvenance(
			resolve(`/o/${organizationSlug}/c/${conversationSlug}/report`),
			provenance
		)
	);
</script>

{#if variant === 'banner'}
	<article
		data-slot="cluster-report-card"
		class="flex flex-col items-start justify-between gap-4 rounded-bubble rounded-tr-none bg-juno-purple px-6 py-6 sm:flex-row sm:items-center sm:px-10"
	>
		<p class="font-heading text-lg font-bold sm:text-xl">
			{m.conversation_cluster_report_card_description()}
		</p>
		<!-- eslint-disable svelte/no-navigation-without-resolve -- href wraps resolve() with whitelisted provenance hints. -->
		<a
			{href}
			target="_blank"
			rel="noreferrer"
			class="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-8 font-heading text-lg font-bold text-background transition-colors hover:bg-foreground/85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
		>
			{m.conversation_cluster_report_card_action()}
			<ExternalLinkIcon class="size-5" />
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</article>
{:else}
	<article
		data-slot="cluster-report-card"
		class="flex h-[156px] w-full flex-col items-center justify-center gap-4 rounded-[16px] border bg-card p-5 text-center shadow-[0_8px_22px_#0000000d]"
		style:border-color={accent}
	>
		<p class="max-w-[290px] text-sm leading-5 font-medium" style:color={accent}>
			{m.conversation_cluster_report_card_description()}
		</p>
		<!-- eslint-disable svelte/no-navigation-without-resolve -- href wraps resolve() with whitelisted provenance hints. -->
		<a
			{href}
			target="_blank"
			rel="noreferrer"
			class="inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
			style:background-color={accent}
		>
			{m.conversation_cluster_report_card_action()}
			<ExternalLinkIcon class="size-4" />
		</a>
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</article>
{/if}
