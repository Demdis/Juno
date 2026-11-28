import {
	Schema,
	type Mark,
	type MarkSpec,
	type Node as ProseMirrorNode,
	type NodeSpec
} from 'prosemirror-model';
import MarkdownIt from 'markdown-it';
import {
	defaultMarkdownParser,
	defaultMarkdownSerializer,
	MarkdownParser,
	MarkdownSerializer,
	schema as defaultMarkdownSchema
} from 'prosemirror-markdown';
import { tableNodes } from 'prosemirror-tables';

type SupportedNodeName =
	| 'doc'
	| 'paragraph'
	| 'blockquote'
	| 'horizontal_rule'
	| 'heading'
	| 'code_block'
	| 'ordered_list'
	| 'bullet_list'
	| 'list_item'
	| 'image'
	| 'hard_break'
	| 'text';
type SupportedMarkName = 'em' | 'strong' | 'link' | 'code';

function getNodeSpec(name: SupportedNodeName): NodeSpec {
	const spec = defaultMarkdownSchema.spec.nodes.get(name);
	if (!spec) throw new Error(`Missing ProseMirror node spec: ${name}`);
	return spec;
}

function getMarkSpec(name: SupportedMarkName): MarkSpec {
	const spec = defaultMarkdownSchema.spec.marks.get(name);
	if (!spec) throw new Error(`Missing ProseMirror mark spec: ${name}`);
	return spec;
}

const tableNodeSpecs = tableNodes({
	tableGroup: 'block',
	cellContent: 'paragraph+',
	cellAttributes: {
		alignment: {
			default: null,
			getFromDOM(element) {
				return element.style.textAlign || null;
			},
			setDOMAttr(value, attrs) {
				if (value) attrs.style = `text-align: ${value}`;
			}
		}
	}
});

export const markdownEditorSchema = new Schema({
	nodes: {
		doc: getNodeSpec('doc'),
		paragraph: getNodeSpec('paragraph'),
		blockquote: getNodeSpec('blockquote'),
		horizontal_rule: getNodeSpec('horizontal_rule'),
		heading: getNodeSpec('heading'),
		code_block: getNodeSpec('code_block'),
		ordered_list: getNodeSpec('ordered_list'),
		bullet_list: getNodeSpec('bullet_list'),
		list_item: getNodeSpec('list_item'),
		image: getNodeSpec('image'),
		hard_break: getNodeSpec('hard_break'),
		table: tableNodeSpecs.table,
		table_row: tableNodeSpecs.table_row,
		table_cell: tableNodeSpecs.table_cell,
		table_header: tableNodeSpecs.table_header,
		raw_block: {
			group: 'block',
			atom: true,
			selectable: true,
			attrs: { markdown: { default: '' } },
			toDOM(node) {
				return [
					'pre',
					{ class: 'markdown-raw-block', 'data-raw-markdown': 'true' },
					String(node.attrs.markdown)
				];
			}
		},
		text: getNodeSpec('text')
	},
	marks: {
		em: getMarkSpec('em'),
		strong: getMarkSpec('strong'),
		link: getMarkSpec('link'),
		code: getMarkSpec('code')
	}
});

function convertMarks(marks: readonly Mark[]): Mark[] {
	return marks.flatMap((mark) => {
		const type = markdownEditorSchema.marks[mark.type.name];
		return type ? [type.create(mark.attrs)] : [];
	});
}

const RAW_BLOCK_PREFIX = 'juno-raw-block-';

function rawBlockIndex(node: ProseMirrorNode): number | null {
	if (node.type.name !== 'paragraph' || node.childCount !== 1) return null;
	const child = node.firstChild;
	if (child?.type.name !== 'image' || typeof child.attrs.alt !== 'string') return null;
	if (!child.attrs.alt.startsWith(RAW_BLOCK_PREFIX)) return null;
	const index = Number(child.attrs.alt.slice(RAW_BLOCK_PREFIX.length));
	return Number.isInteger(index) ? index : null;
}

function convertNode(node: ProseMirrorNode, rawBlocks: string[]): ProseMirrorNode | null {
	const protectedBlockIndex = rawBlockIndex(node);
	if (protectedBlockIndex !== null && rawBlocks[protectedBlockIndex] !== undefined) {
		return markdownEditorSchema.nodes.raw_block.create({
			markdown: rawBlocks[protectedBlockIndex]
		});
	}

	const type = markdownEditorSchema.nodes[node.type.name];
	if (!type) return null;
	if (node.isText) return markdownEditorSchema.text(node.text ?? '', convertMarks(node.marks));

	const children: ProseMirrorNode[] = [];
	node.forEach((child) => {
		const converted = convertNode(child, rawBlocks);
		if (converted) children.push(converted);
	});
	return type.createAndFill(node.attrs, children, convertMarks(node.marks));
}

function frontmatterEnd(lines: string[], index: number): number | null {
	if (index !== 0 || lines[index].trim() !== '---') return null;
	const closingIndex = lines.findIndex((line, candidate) => candidate > 0 && line.trim() === '---');
	return closingIndex > 0 ? closingIndex + 1 : null;
}

function customBlockEnd(lines: string[], index: number): number | null {
	if (!/^::[A-Za-z][\w-]*(?:\{.*\})?\s*$/.test(lines[index])) return null;
	let end = index + 1;
	while (end < lines.length && lines[end].trim() !== '::') end += 1;
	return end < lines.length ? end + 1 : null;
}

function rawBlockEnd(lines: string[], index: number): number | null {
	return frontmatterEnd(lines, index) ?? customBlockEnd(lines, index);
}

function protectRawMarkdown(markdown: string): { markdown: string; rawBlocks: string[] } {
	const lines = markdown.split('\n');
	const output: string[] = [];
	const rawBlocks: string[] = [];

	function protect(start: number, end: number): void {
		if (output.at(-1) !== '') output.push('');
		const index = rawBlocks.push(lines.slice(start, end).join('\n')) - 1;
		output.push(`![${RAW_BLOCK_PREFIX}${index}](juno:raw-block)`, '');
	}

	for (let index = 0; index < lines.length;) {
		const end = rawBlockEnd(lines, index);
		if (end !== null) {
			protect(index, end);
			index = end;
			continue;
		}
		output.push(lines[index]);
		index += 1;
	}

	return { markdown: output.join('\n'), rawBlocks };
}

// Treat HTML-looking input as editable text instead of emitting unsupported
// html_block/html_inline tokens that would leave the editor surface unmounted.
const tableMarkdownTokenizer = new MarkdownIt('commonmark', { html: false }).enable('table');
tableMarkdownTokenizer.core.ruler.push('juno_table_cell_paragraphs', (state) => {
	const tokens: typeof state.tokens = [];
	for (const token of state.tokens) {
		if (token.type === 'th_close' || token.type === 'td_close') {
			tokens.push(new state.Token('paragraph_close', 'p', -1));
		}
		tokens.push(token);
		if (token.type === 'th_open' || token.type === 'td_open') {
			tokens.push(new state.Token('paragraph_open', 'p', 1));
		}
	}
	state.tokens = tokens;
});

function tableCellAttrs(token: { attrGet(name: string): string | null }) {
	const style = token.attrGet('style');
	const alignment = style?.match(/text-align:\s*(left|center|right)/)?.[1] ?? null;
	return { alignment };
}

const tableMarkdownParser = new MarkdownParser(markdownEditorSchema, tableMarkdownTokenizer, {
	...defaultMarkdownParser.tokens,
	table: { block: 'table' },
	thead: { ignore: true },
	tbody: { ignore: true },
	tr: { block: 'table_row' },
	th: { block: 'table_header', getAttrs: tableCellAttrs },
	td: { block: 'table_cell', getAttrs: tableCellAttrs }
});

function serializeTableCell(cell: ProseMirrorNode): string {
	const document = markdownEditorSchema.nodes.doc.create(null, cell.content);
	const content = defaultMarkdownSerializer.serialize(document).trim();
	return content
		.replace(/\\\\\n/g, '<br>')
		.replace(/\n+/g, ' ')
		.replace(/(^|[^\\])\|/g, '$1\\|');
}

function serializeTableRow(row: ProseMirrorNode): string {
	const cells: string[] = [];
	row.forEach((cell) => cells.push(serializeTableCell(cell)));
	return `| ${cells.join(' | ')} |`;
}

function tableDelimiter(cell: ProseMirrorNode): string {
	switch (cell.attrs.alignment) {
		case 'left':
			return ':---';
		case 'center':
			return ':---:';
		case 'right':
			return '---:';
		default:
			return '---';
	}
}

const markdownSerializer = new MarkdownSerializer(
	{
		...defaultMarkdownSerializer.nodes,
		table(state, node) {
			const header = node.firstChild;
			if (!header) return;
			state.write(serializeTableRow(header));
			state.ensureNewLine();
			const delimiters: string[] = [];
			header.forEach((cell) => delimiters.push(tableDelimiter(cell)));
			state.write(`| ${delimiters.join(' | ')} |`);
			state.ensureNewLine();
			for (let index = 1; index < node.childCount; index += 1) {
				state.write(serializeTableRow(node.child(index)));
				state.ensureNewLine();
			}
			state.closeBlock(node);
		},
		table_row() {},
		table_cell() {},
		table_header() {},
		raw_block(state, node) {
			state.write(String(node.attrs.markdown));
			state.closeBlock(node);
		}
	},
	defaultMarkdownSerializer.marks
);

export function parseMarkdown(markdown: string): ProseMirrorNode {
	const protectedMarkdown = protectRawMarkdown(markdown);
	const converted = convertNode(
		tableMarkdownParser.parse(protectedMarkdown.markdown),
		protectedMarkdown.rawBlocks
	);
	if (!converted) throw new Error('Markdown could not be converted to an editor document.');
	return converted;
}

export function serializeMarkdown(document: ProseMirrorNode): string {
	return markdownSerializer.serialize(document);
}
