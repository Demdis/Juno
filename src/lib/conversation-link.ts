export type ConversationLinkSource = { id: string; name: string; slug: string };

export type ConversationLinkSourceMode =
	| { kind: 'select'; sources: ConversationLinkSource[] }
	| { kind: 'fixed'; source: ConversationLinkSource };

const conversationPathPattern = /^\/o\/[^/]+\/c\/[^/]+\/?$/;
const channelMaxLength = 200;

export const buildConversationLink = (
	basePath: string,
	input: { sourceSlug?: string | null; channel?: string | null } = {}
) => {
	if (!basePath.startsWith('/') || basePath.startsWith('//')) {
		throw new Error('Conversation link must use a local path');
	}
	const url = new URL(basePath, 'https://conversation.invalid');
	if (
		url.origin !== 'https://conversation.invalid' ||
		!conversationPathPattern.test(url.pathname)
	) {
		throw new Error('Invalid conversation path');
	}

	const sourceSlug = input.sourceSlug?.trim() || null;
	const channel = input.channel?.trim() || null;
	if (channel && channel.length > channelMaxLength) {
		throw new Error('Channel must be at most 200 characters');
	}
	url.searchParams.delete('source');
	url.searchParams.delete('channel');
	if (sourceSlug) url.searchParams.set('source', sourceSlug);
	if (channel) url.searchParams.set('channel', channel);
	url.searchParams.sort();
	return `${url.pathname}${url.search}${url.hash}`;
};
