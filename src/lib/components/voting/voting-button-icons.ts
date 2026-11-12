import type { VotingButtonIconId } from '$lib/conversation-voting/voting-buttons';
import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
import CheckIcon from '@lucide/svelte/icons/check';
import MinusIcon from '@lucide/svelte/icons/minus';
import XIcon from '@lucide/svelte/icons/x';
import type { Component } from 'svelte';

export type VotingButtonIconComponent = Component<{
	class?: string;
	'data-icon'?: VotingButtonIconId;
}>;

export const votingButtonIconOptions: readonly VotingButtonIconId[] = [
	'thumbs-down',
	'thumbs-up',
	'x',
	'arrow-right',
	'check',
	'minus',
	'none'
];

const icons: Partial<Record<VotingButtonIconId, VotingButtonIconComponent>> = {
	x: XIcon,
	'arrow-right': ArrowRightIcon,
	check: CheckIcon,
	minus: MinusIcon
};

export const resolveVotingButtonIcon = (
	icon: VotingButtonIconId
): VotingButtonIconComponent | null => icons[icon] ?? null;
