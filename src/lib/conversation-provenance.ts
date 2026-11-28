/** Navigation hints only. The participant repository validates sources and owns first touch. */
export type ConversationProvenance = {
	sourceSlug?: string | null;
	channel?: string | null;
};

export const conversationProvenanceFromUrl = (url: URL): ConversationProvenance => ({
	sourceSlug: url.searchParams.get('source'),
	channel: url.searchParams.get('channel')
});

/** Never forward identity credentials, embed context, or an arbitrary query string. */
export const withConversationProvenance = (
	path: string,
	provenance?: ConversationProvenance
): string => {
	const origin = 'https://conversation.invalid';
	const url = new URL(path, origin);
	if (!path.startsWith('/') || path.startsWith('//') || url.origin !== origin) {
		throw new Error('Conversation navigation requires a local path');
	}
	url.search = '';
	url.hash = '';
	const source = provenance?.sourceSlug?.trim();
	// Match the existing participant channel normalization without rejecting navigation.
	const channel = provenance?.channel?.trim().slice(0, 200);
	if (source) url.searchParams.set('source', source);
	if (channel) url.searchParams.set('channel', channel);
	url.searchParams.sort();
	return `${url.pathname}${url.search}`;
};
