import type {
	ConversationOption,
	VoteValue as ConversationVoteValue
} from '$lib/conversation-voting/contracts';

export type VoteValue = ConversationVoteValue;
export type VotingOption = ConversationOption;

export type ComponentAction<T> = (value: T) => void | Promise<void>;
