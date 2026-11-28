import { describe, expect, it } from 'vitest';
import type { ComarkElement, ComarkNode, ComarkPlugin } from 'comark';
import { parseSafeMarkdown } from './markdown-safety';

function elements(nodes: ComarkNode[]): ComarkElement[] {
	return nodes.flatMap((node): ComarkElement[] =>
		typeof node === 'string' || node[0] === null
			? []
			: [node, ...elements(node.slice(2) as ComarkNode[])]
	);
}

describe('Markdown safety', () => {
	it.each([
		'<iframe srcdoc="<script>alert(1)</script>"></iframe>',
		'<script>alert(1)</script>',
		'<style>body { display:none }</style>',
		'<form action="https://evil.test"><input autofocus onfocus="alert(1)"></form>',
		'<img src="x" onerror="alert(1)">'
	])('treats raw HTML as text even when a caller enables HTML: %s', async (markdown) => {
		const tree = await parseSafeMarkdown(markdown, { html: true, linkify: false });
		expect(elements(tree.nodes).map(([tag]) => tag)).toEqual(['p']);
		// Comark attribute syntax may consume braces, but HTML must remain text.
		expect(tree.nodes[0]?.[2]).toEqual(expect.stringContaining(markdown.split('>')[0] + '>'));
	});

	it('removes custom and executable Comark directives, including nested ones', async () => {
		const tree = await parseSafeMarkdown(
			[
				':iframe{srcdoc="bad"}',
				'::script\nalert(1)\n::',
				'::style\nbody { display:none }\n::',
				'::form\n:input{autofocus onfocus="alert(1)"}\n::',
				'::custom-widget\n**hidden**\n::',
				'> :iframe{src="https://evil.test"}',
				'**visible**'
			].join('\n\n')
		);
		expect(elements(tree.nodes).map(([tag]) => tag)).toEqual(['blockquote', 'p', 'strong']);
		expect(JSON.stringify(tree.nodes)).not.toMatch(/iframe|script|style|form|custom-widget|hidden/);
		expect(JSON.stringify(tree.nodes)).toContain('visible');
	});

	it('strips event handlers, HTML injection, CSS and bound directive props', async () => {
		const tree = await parseSafeMarkdown(
			[
				'[link](https://example.test "Title"){onclick="alert(1)" ONFOCUS="alert(1)" style="color:red" innerHTML="bad" :innerHTML=data.html :href=data.url target=_blank}',
				'![photo](https://example.test/photo.png "Photo"){onerror="alert(1)" srcdoc="bad" :src=data.url class=bad}',
				'**bold**{innerHTML="bad" style="display:none" :onclick=data.handler}'
			].join('\n\n')
		);
		expect(
			elements(tree.nodes)
				.filter(([tag]) => tag !== 'p')
				.map(([tag, props]) => [tag, props])
		).toEqual([
			['a', { href: 'https://example.test', title: 'Title' }],
			['img', { src: 'https://example.test/photo.png', alt: 'photo', title: 'Photo' }],
			['strong', {}]
		]);
	});

	it.each([
		'javascript:alert(1)',
		'JaVaScRiPt:alert(1)',
		'vbscript:alert(1)',
		'data:text/html,bad',
		'data:image/png;base64,AAAA',
		'file:///etc/passwd',
		'ftp://example.test/file',
		'javascript%3Aalert(1)'
	])('rejects unsafe link and image protocols: %s', async (url) => {
		// Attribute syntax can override Markdown URL validation, so exercise it directly.
		const tree = await parseSafeMarkdown(`:a{href="${url}"}\n\n:img{src="${url}"}`);
		expect(elements(tree.nodes).map(([tag, props]) => [tag, props])).toEqual([
			['a', {}],
			['img', {}]
		]);
	});

	it.each([
		'https://example.test/path',
		'http://example.test',
		'mailto:hello@example.test',
		'tel:+123456789',
		'/relative/path',
		'../photo.png',
		'#heading'
	])('preserves safe links: %s', async (href) => {
		const tree = await parseSafeMarkdown(`[link](${href})`);
		expect(elements(tree.nodes).find(([tag]) => tag === 'a')?.[1]).toEqual({ href });
	});

	it('preserves standard Markdown formatting, code, images, lists and aligned tables', async () => {
		const tree = await parseSafeMarkdown(
			[
				'# Heading',
				'## Two',
				'### Three',
				'#### Four',
				'##### Five',
				'###### Six',
				'Paragraph **bold** *emphasis* ~~deleted~~ and `code`.',
				'> Quote',
				'- one\n- two',
				'3. three\n4. four',
				'---',
				'line  \nbreak',
				'```js\nconst example = "<script>";\n```',
				'![alt](/photo.png "title")',
				'| Left | Center | Right |\n| :--- | :---: | ---: |\n| a | b | c |'
			].join('\n\n')
		);
		const nodes = elements(tree.nodes);
		expect(nodes.map(([tag]) => tag)).toEqual(
			expect.arrayContaining([
				'h1',
				'h2',
				'h3',
				'h4',
				'h5',
				'h6',
				'p',
				'strong',
				'em',
				'del',
				'code',
				'blockquote',
				'ul',
				'ol',
				'li',
				'hr',
				'br',
				'pre',
				'img',
				'table',
				'thead',
				'tbody',
				'tr',
				'th',
				'td'
			])
		);
		expect(nodes.find(([tag]) => tag === 'ol')?.[1]).toEqual({ start: 3 });
		expect(nodes.filter(([tag]) => tag === 'th').map(([, props]) => props)).toEqual([
			{ align: 'left' },
			{ align: 'center' },
			{ align: 'right' }
		]);
		expect(nodes.find(([tag]) => tag === 'img')?.[1]).toEqual({
			src: '/photo.png',
			alt: 'alt',
			title: 'title'
		});
		expect(nodes.find(([tag]) => tag === 'pre')?.[1]).toEqual({});
		expect(JSON.stringify(tree.nodes)).toContain('<script>');
	});

	it('runs the mandatory guards after caller plugins without modifying their array', async () => {
		const plugin: ComarkPlugin = {
			name: 'security',
			post({ tree }) {
				tree.nodes.push(
					['iframe', { srcdoc: '<script>bad</script>' }],
					['a', { href: 'javascript:alert(1)', ':href': 'data.url', innerHTML: 'bad' }, 'link'],
					['p', { style: 'display:none' }, ['custom-widget', {}, 'bad']],
					['ol', { start: '1;alert(1)' }],
					['td', { style: 'text-align:left;background:url(bad)', align: 'bad' }]
				);
			}
		};
		const plugins = [plugin];
		Object.freeze(plugins);
		const tree = await parseSafeMarkdown('text', {}, plugins);
		expect(tree.nodes).toEqual([
			['p', {}, 'text'],
			['a', {}, 'link'],
			['p', {}],
			['ol', {}],
			['td', {}]
		]);
		expect(plugins).toEqual([plugin]);
	});

	it('does not allow duplicate plugin names to suppress the guards', async () => {
		const tree = await parseSafeMarkdown(':iframe{srcdoc=bad}', {}, [
			{ name: 'juno-markdown-security' },
			{ name: 'juno-markdown-safe-props' }
		]);
		expect(tree.nodes).toEqual([]);
	});

	it('rejects malformed URI escapes so the renderer uses its escaped text fallback', async () => {
		await expect(parseSafeMarkdown(':a{href="https://example.test/%ZZ"}')).rejects.toThrow(
			URIError
		);
	});
});
