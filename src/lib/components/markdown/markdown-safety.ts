import { parse } from 'comark';
import type { ComarkElementAttributes, ComarkNode, ComarkPlugin, ParseOptions } from 'comark';
import security from 'comark/plugins/security';

const allowedTags = [
	'p',
	'strong',
	'em',
	'a',
	'ul',
	'ol',
	'li',
	'blockquote',
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'pre',
	'code',
	'hr',
	'br',
	'img',
	'table',
	'thead',
	'tbody',
	'tr',
	'th',
	'td',
	'del',
	's'
];
const allowedTagSet = new Set(allowedTags);

function safeProps(tag: string, props: ComarkElementAttributes): ComarkElementAttributes {
	const safe: ComarkElementAttributes = {};
	const keys = tag === 'a' ? ['href', 'title'] : tag === 'img' ? ['src', 'alt', 'title'] : [];
	for (const key of keys) {
		if (typeof props[key] === 'string') safe[key] = props[key];
	}
	if (
		tag === 'ol' &&
		(typeof props.start === 'number' ||
			(typeof props.start === 'string' && /^-?\d+$/.test(props.start))) &&
		Number.isSafeInteger(Number(props.start))
	) {
		safe.start = Number(props.start);
	}
	if (tag === 'th' || tag === 'td') {
		// Comark emits table alignment as style. Preserve only that exact value as
		// a native align attribute, never arbitrary CSS from attribute syntax.
		const alignment =
			props.align ??
			(typeof props.style === 'string'
				? /^text-align:(left|center|right)$/.exec(props.style)?.[1]
				: undefined);
		if (alignment === 'left' || alignment === 'center' || alignment === 'right') {
			safe.align = alignment;
		}
	}
	return safe;
}

function safeNodes(nodes: ComarkNode[]): ComarkNode[] {
	return nodes.flatMap((node): ComarkNode[] => {
		if (typeof node === 'string') return [node];
		const [tag, props, ...children] = node;
		if (tag === null || !allowedTagSet.has(tag)) return [];
		return [[tag, safeProps(tag, props), ...safeNodes(children)]];
	});
}

export function parseSafeMarkdown(
	markdown: string,
	options: Omit<ParseOptions, 'plugins'> = {},
	plugins: ComarkPlugin[] = []
) {
	const securityPlugin = {
		...security({
			allowedTags,
			allowedProtocols: ['http', 'https', 'mailto', 'tel'],
			allowDataImages: false
		}),
		name: 'juno-markdown-security'
	};
	const safePropsPlugin: ComarkPlugin = {
		name: 'juno-markdown-safe-props',
		post({ tree }) {
			// Drop bindings (:href, :innerHTML, etc.), component props and all
			// nonstandard attributes before the renderer can resolve them with data.
			tree.nodes = safeNodes(tree.nodes);
		}
	};
	// Comark deduplicates by name, keeping the first occurrence. Reserve our
	// names so a caller plugin cannot accidentally suppress the final guards.
	return parse(markdown, {
		...options,
		html: false,
		plugins: [
			...plugins.filter(
				(plugin) => plugin.name !== securityPlugin.name && plugin.name !== safePropsPlugin.name
			),
			securityPlugin,
			safePropsPlugin
		]
	});
}
