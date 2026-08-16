import { describe, expect, it } from 'vitest';
import { markdownEditorSchema, parseMarkdown, serializeMarkdown } from './markdown';

describe('Markdown editor document conversion', () => {
	it('parses and serializes supported Markdown', () => {
		const markdown = [
			'# Heading',
			'',
			'A **bold** and *italic* [link](https://example.com).',
			'',
			'- One',
			'- Two',
			'',
			'> Quote'
		].join('\n');
		const document = parseMarkdown(markdown);
		const serialized = serializeMarkdown(document);

		expect(document.firstChild?.type).toBe(markdownEditorSchema.nodes.heading);
		expect(serialized).toContain('**bold**');
		expect(serialized).toContain('[link](https://example.com)');
		expect(serialized).toContain('* One');
		expect(serialized).toContain('> Quote');
	});

	it('uses editable table nodes and preserves custom raw blocks', () => {
		const markdown = [
			'---',
			'title: Example',
			'---',
			'',
			'| **Tool** | Purpose |',
			'| :--- | ---: |',
			'| Read | Inspect |',
			'',
			'::note{name="Example"}',
			'Body',
			'::'
		].join('\n');
		const document = parseMarkdown(markdown);
		const serialized = serializeMarkdown(document);
		const table = document.content.content.find((node) => node.type.name === 'table');

		expect(table).toBeDefined();
		expect(table?.firstChild?.firstChild?.attrs.alignment).toBe('left');
		expect(table?.firstChild?.lastChild?.attrs.alignment).toBe('right');
		expect(document.content.content.filter((node) => node.type.name === 'raw_block')).toHaveLength(
			2
		);
		expect(serialized).toContain('title: Example');
		expect(serialized).toContain('| **Tool** | Purpose |\n| :--- | ---: |\n| Read | Inspect |');
		expect(serialized).toContain('::note{name="Example"}\nBody\n::');
	});

	it('keeps HTML-looking pasted text editable', () => {
		const document = parseMarkdown('<section>Owner < 50% and value > 10</section>');

		expect(document.textContent).toBe('<section>Owner < 50% and value > 10</section>');
		expect(serializeMarkdown(document)).toContain('Owner');
	});
});
