import type { VotingButtonIconId } from '$lib/conversation-voting/voting-buttons';
import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
import CheckIcon from '@lucide/svelte/icons/check';
import XIcon from '@lucide/svelte/icons/x';
import type { Component } from 'svelte';

export type VotingButtonIconComponent = Component<{ class?: string }>;

export const votingButtonIconOptions: readonly VotingButtonIconId[] = [
	'x',
	'arrow-right',
	'check',
	'none'
];

const icons: Record<Exclude<VotingButtonIconId, 'none'>, VotingButtonIconComponent> = {
	x: XIcon,
	'arrow-right': ArrowRightIcon,
	check: CheckIcon
};

export const resolveVotingButtonIcon = (
	icon: VotingButtonIconId
): VotingButtonIconComponent | null => (icon === 'none' ? null : icons[icon]);
