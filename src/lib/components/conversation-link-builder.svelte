<script lang="ts">
	import FilterableSelect from '$lib/components/filterable-select.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { buildConversationLink, type ConversationLinkSourceMode } from '$lib/conversation-link';
	import * as m from '$lib/paraglide/messages';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CopyIcon from '@lucide/svelte/icons/copy';

	let { basePath, mode }: { basePath: string; mode: ConversationLinkSourceMode } = $props();
	let selectedSourceSlug = $state('');
	let channel = $state('');
	let copyState = $state<'idle' | 'copied' | 'failed'>('idle');
	const suggestions = [
		{ label: m.conversation_admin_link_suggestion_instagram(), value: 'Instagram' },
		{ label: m.conversation_admin_link_suggestion_facebook(), value: 'Facebook' },
		{ label: m.conversation_admin_link_suggestion_email(), value: 'Email' },
		{ label: m.conversation_admin_link_suggestion_qr(), value: 'QR code' }
	];
	const sourceSlug = $derived(mode.kind === 'fixed' ? mode.source.slug : selectedSourceSlug);
	const relativeLink = $derived(buildConversationLink(basePath, { sourceSlug, channel }));
	const sourceOptions = $derived(
		mode.kind === 'select'
			? [
					{ value: '', label: m.conversation_admin_link_direct_option() },
					...mode.sources.map((source) => ({ value: source.slug, label: source.name }))
				]
			: []
	);

	const clearFeedback = () => (copyState = 'idle');
	const chooseSuggestion = (suggestion: string) => {
		channel = suggestion;
		clearFeedback();
	};
	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(new URL(relativeLink, window.location.origin).href);
			copyState = 'copied';
		} catch {
			copyState = 'failed';
		}
	};
</script>

<div class="space-y-5">
	{#if mode.kind === 'select'}
		<div class="space-y-2">
			<label for="conversation-link-source" class="text-sm font-medium">
				{m.conversation_admin_link_source_label()}
			</label>
			<FilterableSelect
				id="conversation-link-source"
				bind:value={selectedSourceSlug}
				options={sourceOptions}
				placeholder={m.conversation_admin_link_direct_option()}
				searchPlaceholder={m.conversation_admin_link_source_search()}
				emptyLabel={m.conversation_admin_link_source_empty()}
				onValueChange={clearFeedback}
			/>
			<p class="text-xs text-muted-foreground">{m.conversation_admin_link_source_help()}</p>
		</div>
	{:else}
		<div class="rounded-md border bg-muted/40 px-3 py-2">
			<p class="text-xs font-medium text-muted-foreground">
				{m.conversation_admin_link_fixed_source_label()}
			</p>
			<p class="text-sm font-medium">{mode.source.name}</p>
		</div>
	{/if}

	<div class="space-y-2">
		<label for="conversation-link-channel" class="text-sm font-medium">
			{m.conversation_admin_link_channel_label()}
		</label>
		<Input
			id="conversation-link-channel"
			maxlength={200}
			placeholder={m.conversation_admin_link_channel_placeholder()}
			bind:value={channel}
			oninput={clearFeedback}
		/>
		<p class="text-xs text-muted-foreground">{m.conversation_admin_link_channel_help()}</p>
		<div class="flex flex-wrap gap-2" aria-label={m.conversation_admin_link_suggestions_label()}>
			{#each suggestions as suggestion (suggestion.value)}
				<Button
					type="button"
					variant="outline"
					size="sm"
					onclick={() => chooseSuggestion(suggestion.value)}
				>
					{suggestion.label}
				</Button>
			{/each}
		</div>
	</div>

	<div class="space-y-2">
		<label for="conversation-link-preview" class="text-sm font-medium">
			{m.conversation_admin_link_preview_label()}
		</label>
		<div class="flex flex-col gap-2 sm:flex-row">
			<Input id="conversation-link-preview" value={relativeLink} readonly />
			<Button type="button" class="shrink-0" onclick={copyLink}>
				{#if copyState === 'copied'}
					<CheckIcon class="size-4" />
					{m.conversation_admin_link_copied_action()}
				{:else}
					<CopyIcon class="size-4" />
					{m.conversation_admin_link_copy_action()}
				{/if}
			</Button>
		</div>
		<p
			class:text-destructive={copyState === 'failed'}
			class="min-h-5 text-sm text-muted-foreground"
			role="status"
			aria-live="polite"
		>
			{copyState === 'copied'
				? m.conversation_admin_link_copied_feedback()
				: copyState === 'failed'
					? m.conversation_admin_link_copy_failed()
					: ''}
		</p>
	</div>
</div>
