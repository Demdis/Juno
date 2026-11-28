import type {
	ConversationOtherOption,
	ConversationOption,
	VoteValue as ConversationVoteValue
} from '$lib/conversation-voting/contracts';

export type VoteValue = ConversationVoteValue;
export type VotingOption = ConversationOption;
export type VotingOtherOption = ConversationOtherOption;
export type SingleSelectComponentAnswer = { value: string | null; otherText?: string };
export type MultipleSelectComponentAnswer = { values: string[]; otherText?: string };

export type ComponentAction<T> = (value: T) => void | Promise<void>;
