<script lang="ts" module>
	import type { VotingButtonIconId } from '$lib/conversation-voting/voting-buttons';

	export type VotingActionIconId = VotingButtonIconId | 'sign-in' | 'user-plus';
</script>

<script lang="ts">
	import { SignInIcon, ThumbsDownIcon, ThumbsUpIcon, UserPlusIcon } from 'phosphor-svelte';
	import { resolveVotingButtonIcon } from './voting-button-icons';

	let { icon, class: className }: { icon: VotingActionIconId; class?: string } = $props();

	const Icon = $derived(
		icon === 'sign-in' || icon === 'user-plus' ? null : resolveVotingButtonIcon(icon)
	);
</script>

{#if icon === 'thumbs-down'}
	<ThumbsDownIcon class={className} weight="duotone" data-icon={icon} />
{:else if icon === 'thumbs-up'}
	<ThumbsUpIcon class={className} weight="duotone" data-icon={icon} />
{:else if icon === 'sign-in'}
	<SignInIcon class={className} weight="bold" data-icon={icon} />
{:else if icon === 'user-plus'}
	<UserPlusIcon class={className} weight="bold" data-icon={icon} />
{:else if Icon}
	<Icon class={className} data-icon={icon} />
{/if}
