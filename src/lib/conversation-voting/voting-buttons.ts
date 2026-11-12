import type { VoteValue } from './contracts';

export const votingButtonActions = ['disagree', 'skip', 'agree'] as const satisfies VoteValue[];
export const votingButtonIconIds = [
	'thumbs-down',
	'thumbs-up',
	'x',
	'arrow-right',
	'check',
	'minus',
	'none'
] as const;

export type VotingButtonIconId = (typeof votingButtonIconIds)[number];
export type VotingButtonLabels = Record<VoteValue, string>;
export type VotingButtonIcons = Record<VoteValue, VotingButtonIconId>;

export interface VotingButtonConfiguration {
	icons: VotingButtonIcons;
	translations: Record<string, VotingButtonLabels>;
}

export const defaultVotingButtonIcons: VotingButtonIcons = {
	disagree: 'x',
	skip: 'minus',
	agree: 'check'
};

export const isVotingButtonIconId = (value: string): value is VotingButtonIconId =>
	votingButtonIconIds.some((icon) => icon === value);
