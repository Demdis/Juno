<script lang="ts">
	import type { VotingButtonIconId } from '$lib/conversation-voting/voting-buttons';
	import { ThumbsDownIcon, ThumbsUpIcon } from 'phosphor-svelte';
	import { resolveVotingButtonIcon } from './voting-button-icons';

	let { icon, class: className }: { icon: VotingButtonIconId; class?: string } = $props();

	const Icon = $derived(resolveVotingButtonIcon(icon));
</script>

{#if icon === 'thumbs-down'}
	<ThumbsDownIcon class={className} weight="duotone" data-icon={icon} />
{:else if icon === 'thumbs-up'}
	<ThumbsUpIcon class={className} weight="duotone" data-icon={icon} />
{:else if Icon}
	<Icon class={className} data-icon={icon} />
{/if}
