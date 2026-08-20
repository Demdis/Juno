<script lang="ts">
	import { resolve } from '$app/paths';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import * as m from '$lib/paraglide/messages';

	let {
		organizationSlug,
		conversationSlug,
		accent = 'var(--color-primary)'
	}: {
		organizationSlug: string;
		conversationSlug: string;
		accent?: string;
	} = $props();
	const href = $derived(resolve(`/o/${organizationSlug}/c/${conversationSlug}/report`));
</script>

<article
	data-slot="cluster-report-card"
	class="flex h-[156px] w-full flex-col items-center justify-center gap-4 rounded-[16px] border bg-card p-5 text-center shadow-[0_8px_22px_#0000000d]"
	style:border-color={accent}
>
	<p class="max-w-[290px] text-sm leading-5 font-medium" style:color={accent}>
		{m.conversation_cluster_report_card_description()}
	</p>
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
</article>
