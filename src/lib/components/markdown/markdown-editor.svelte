<script lang="ts">
	import { onMount } from 'svelte';
	import Redo2 from '@lucide/svelte/icons/redo-2';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import X from '@lucide/svelte/icons/x';
	import { baseKeymap, lift, setBlockType, toggleMark, wrapIn } from 'prosemirror-commands';
	import { history, redo, redoDepth, undo, undoDepth } from 'prosemirror-history';
	import { keymap } from 'prosemirror-keymap';
	import type { MarkType, NodeType } from 'prosemirror-model';
	import { liftListItem, sinkListItem, splitListItem, wrapInList } from 'prosemirror-schema-list';
	import { EditorState, Plugin, type Command } from 'prosemirror-state';
	import { EditorView } from 'prosemirror-view';
	import {
		addColumnAfter,
		addRowAfter,
		deleteColumn,
		deleteRow,
		deleteTable,
		goToNextCell,
		isInTable,
		tableEditing
	} from 'prosemirror-tables';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as m from '$lib/paraglide/messages';
	import { markdownEditorSchema, parseMarkdown, serializeMarkdown } from './markdown';

	interface Props {
		value?: string;
		disabled?: boolean;
		maxLength?: number;
		minHeight?: string;
		ariaLabel?: string;
		onChange?: (value: string) => void;
	}

	let {
		value = $bindable(''),
		disabled = false,
		maxLength,
		minHeight = '12rem',
		ariaLabel = m.markdown_editor_aria_label(),
		onChange
	}: Props = $props();

	let editorElement: HTMLDivElement;
	let editorView: EditorView | undefined;
	let lastAppliedValue = '';
	let blockType = $state('paragraph');
	let boldActive = $state(false);
	let italicActive = $state(false);
	let bulletListActive = $state(false);
	let orderedListActive = $state(false);
	let blockquoteActive = $state(false);
	let tableActive = $state(false);
	let linkActive = $state(false);
	let canUndo = $state(false);
	let canRedo = $state(false);
	let linkDialogOpen = $state(false);
	let linkUrl = $state('');

	const { paragraph, heading, bullet_list, ordered_list, list_item, blockquote } =
		markdownEditorSchema.nodes;
	const { strong, em, link } = markdownEditorSchema.marks;

	function markIsActive(type: MarkType): boolean {
		if (!editorView) return false;
		const { selection } = editorView.state;
		if (selection.empty)
			return Boolean(
				(editorView.state.storedMarks ?? selection.$from.marks()).some((mark) => mark.type === type)
			);
		return editorView.state.doc.rangeHasMark(selection.from, selection.to, type);
	}

	function hasAncestor(type: NodeType): boolean {
		if (!editorView) return false;
		const { selection } = editorView.state;
		for (let depth = selection.$from.depth; depth >= 0; depth -= 1) {
			if (selection.$from.node(depth).type === type) return true;
		}
		return false;
	}

	function updateToolbarState(): void {
		if (!editorView) return;
		const { state } = editorView;
		const parent = state.selection.$from.parent;
		blockType = parent.type === heading ? `heading-${parent.attrs.level}` : 'paragraph';
		boldActive = markIsActive(strong);
		italicActive = markIsActive(em);
		bulletListActive = hasAncestor(bullet_list);
		orderedListActive = hasAncestor(ordered_list);
		blockquoteActive = hasAncestor(blockquote);
		tableActive = isInTable(state);
		linkActive = markIsActive(link);
		canUndo = undoDepth(state) > 0;
		canRedo = redoDepth(state) > 0;
	}

	function createState(markdown: string): EditorState {
		return EditorState.create({
			doc: parseMarkdown(markdown),
			plugins: [
				new Plugin({
					filterTransaction(transaction) {
						return (
							!transaction.docChanged ||
							maxLength === undefined ||
							serializeMarkdown(transaction.doc).length <= maxLength
						);
					}
				}),
				history(),
				keymap({
					'Mod-z': undo,
					'Shift-Mod-z': redo,
					'Mod-y': redo,
					'Mod-b': toggleMark(strong),
					'Mod-i': toggleMark(em),
					Enter: splitListItem(list_item),
					Tab: sinkListItem(list_item),
					'Shift-Tab': liftListItem(list_item)
				}),
				keymap({
					Tab: goToNextCell(1),
					'Shift-Tab': goToNextCell(-1)
				}),
				keymap(baseKeymap),
				tableEditing()
			]
		});
	}

	function run(command: Command): void {
		if (!editorView || disabled) return;
		command(editorView.state, editorView.dispatch, editorView);
		editorView.focus();
		updateToolbarState();
	}

	function findAncestorDepth(...types: NodeType[]): number | null {
		if (!editorView) return null;
		const { selection } = editorView.state;
		for (let depth = selection.$from.depth; depth > 0; depth -= 1) {
			if (types.includes(selection.$from.node(depth).type)) return depth;
		}
		return null;
	}

	function toggleList(type: NodeType): void {
		if (!editorView || disabled) return;
		const depth = findAncestorDepth(bullet_list, ordered_list);
		if (depth !== null) {
			const currentType = editorView.state.selection.$from.node(depth).type;
			if (currentType === type) {
				run(liftListItem(list_item));
				return;
			}
			const position = editorView.state.selection.$from.before(depth);
			editorView.dispatch(editorView.state.tr.setNodeMarkup(position, type));
			editorView.focus();
			return;
		}
		run(wrapInList(type));
	}

	function insertTable(): void {
		const { table, table_row, table_cell, table_header, paragraph } = markdownEditorSchema.nodes;
		const rows = Array.from({ length: 3 }, (_, rowIndex) =>
			table_row.create(
				null,
				Array.from({ length: 3 }, () =>
					(rowIndex === 0 ? table_header : table_cell).create(null, paragraph.create())
				)
			)
		);
		run((state, dispatch) => {
			if (!dispatch) return true;
			dispatch(state.tr.replaceSelectionWith(table.create(null, rows)).scrollIntoView());
			return true;
		});
	}

	function setSelectedBlock(event: Event): void {
		const selected = (event.currentTarget as HTMLSelectElement).value;
		if (selected === 'paragraph') {
			run(setBlockType(paragraph));
			return;
		}
		const level = Number(selected.replace('heading-', ''));
		run(setBlockType(heading, { level }));
	}

	interface LinkRange {
		from: number;
		to: number;
	}

	function getActiveLinkRange(state: EditorState): LinkRange | null {
		const { selection } = state;
		if (!selection.empty) {
			return state.doc.rangeHasMark(selection.from, selection.to, link)
				? { from: selection.from, to: selection.to }
				: null;
		}

		const activeMark = (state.storedMarks ?? selection.$from.marks()).find(
			(mark) => mark.type === link
		);
		if (!activeMark) return null;

		const parentOffset = selection.$from.parentOffset;
		let segmentStart: number | null = null;
		let segmentEnd = 0;
		let matchingRange: LinkRange | null = null;
		selection.$from.parent.forEach((node, offset) => {
			const nodeLink = link.isInSet(node.marks);
			if (nodeLink?.eq(activeMark)) {
				segmentStart ??= offset;
				segmentEnd = offset + node.nodeSize;
				return;
			}
			if (segmentStart !== null && parentOffset > segmentStart && parentOffset < segmentEnd) {
				matchingRange = { from: segmentStart, to: segmentEnd };
			}
			segmentStart = null;
		});
		if (segmentStart !== null && parentOffset > segmentStart && parentOffset < segmentEnd) {
			matchingRange = { from: segmentStart, to: segmentEnd };
		}
		if (!matchingRange) return null;

		const parentStart = selection.$from.start();
		return {
			from: parentStart + matchingRange.from,
			to: parentStart + matchingRange.to
		};
	}

	function openLinkDialog(): void {
		if (!editorView || disabled) return;
		const { state } = editorView;
		const existing = (state.storedMarks ?? state.selection.$from.marks()).find(
			(mark) => mark.type === link
		);
		linkUrl = typeof existing?.attrs.href === 'string' ? existing.attrs.href : '';
		linkDialogOpen = true;
	}

	function removeLink(): void {
		if (!editorView) return;
		const { state } = editorView;
		const range = getActiveLinkRange(state);
		let transaction = state.tr.removeStoredMark(link);
		if (range) transaction = transaction.removeMark(range.from, range.to, link);
		editorView.dispatch(transaction.scrollIntoView());
		linkDialogOpen = false;
	}

	function saveLink(event: SubmitEvent): void {
		event.preventDefault();
		if (!editorView) return;
		const { state } = editorView;
		const { from, to, empty } = state.selection;
		const href = linkUrl.trim();
		if (!href) {
			removeLink();
			return;
		}

		const activeRange = getActiveLinkRange(state);
		let transaction = state.tr;
		if (activeRange) {
			transaction = transaction
				.removeMark(activeRange.from, activeRange.to, link)
				.addMark(activeRange.from, activeRange.to, link.create({ href }));
		} else if (empty) {
			transaction = transaction.addStoredMark(link.create({ href }));
		} else {
			transaction = transaction.addMark(from, to, link.create({ href }));
		}
		editorView.dispatch(transaction.scrollIntoView());
		linkDialogOpen = false;
	}

	function handleLinkDialogOpenChange(open: boolean): void {
		if (open) return;
		linkUrl = '';
		queueMicrotask(() => editorView?.focus());
	}

	function preserveSelection(event: MouseEvent): void {
		event.preventDefault();
	}

	onMount(() => {
		lastAppliedValue = value;
		editorView = new EditorView(editorElement, {
			state: createState(value),
			editable: () => !disabled,
			attributes: {
				role: 'textbox',
				'aria-label': ariaLabel,
				'aria-multiline': 'true',
				'aria-readonly': disabled ? 'true' : 'false',
				tabindex: '0'
			},
			dispatchTransaction(transaction) {
				if (!editorView) return;
				const nextState = editorView.state.apply(transaction);
				editorView.updateState(nextState);
				updateToolbarState();
				if (!transaction.docChanged) return;

				const markdown = serializeMarkdown(nextState.doc);
				lastAppliedValue = markdown;
				value = markdown;
				onChange?.(markdown);
			}
		});
		updateToolbarState();

		return () => {
			editorView?.destroy();
			editorView = undefined;
		};
	});

	$effect(() => {
		const externalValue = value;
		if (!editorView || externalValue === lastAppliedValue) return;
		lastAppliedValue = externalValue;
		editorView.updateState(createState(externalValue));
		updateToolbarState();
	});

	$effect(() => {
		if (!editorView) return;
		editorView.setProps({
			editable: () => !disabled,
			attributes: {
				role: 'textbox',
				'aria-label': ariaLabel,
				'aria-multiline': 'true',
				'aria-readonly': disabled ? 'true' : 'false',
				tabindex: '0'
			}
		});
	});
</script>

<div class="markdown-editor" class:disabled style={`--markdown-editor-min-height: ${minHeight}`}>
	<div class="toolbar" role="toolbar" aria-label={m.markdown_editor_text_formatting()}>
		<div class="toolbar-primary">
			<label>
				<span class="sr-only">{m.markdown_editor_paragraph_style()}</span>
				<select
					aria-label={m.markdown_editor_paragraph_style()}
					value={blockType}
					{disabled}
					onchange={setSelectedBlock}
				>
					<option value="paragraph">{m.markdown_editor_paragraph()}</option>
					<option value="heading-1">{m.markdown_editor_heading_1()}</option>
					<option value="heading-2">{m.markdown_editor_heading_2()}</option>
					<option value="heading-3">{m.markdown_editor_heading_3()}</option>
				</select>
			</label>
			<button
				type="button"
				class:active={boldActive}
				{disabled}
				aria-pressed={boldActive}
				title={m.markdown_editor_bold()}
				onmousedown={preserveSelection}
				onclick={() => run(toggleMark(strong))}><strong>B</strong></button
			>
			<button
				type="button"
				class:active={italicActive}
				{disabled}
				aria-pressed={italicActive}
				title={m.markdown_editor_italic()}
				onmousedown={preserveSelection}
				onclick={() => run(toggleMark(em))}><em>I</em></button
			>
			<button
				type="button"
				class:active={bulletListActive}
				{disabled}
				aria-pressed={bulletListActive}
				title={m.markdown_editor_bullet_list()}
				onmousedown={preserveSelection}
				onclick={() => toggleList(bullet_list)}>{m.markdown_editor_bullet_list()}</button
			>
			<button
				type="button"
				class:active={orderedListActive}
				{disabled}
				aria-pressed={orderedListActive}
				title={m.markdown_editor_ordered_list()}
				onmousedown={preserveSelection}
				onclick={() => toggleList(ordered_list)}>{m.markdown_editor_ordered_list()}</button
			>
			<button
				type="button"
				class:active={blockquoteActive}
				{disabled}
				aria-pressed={blockquoteActive}
				title={m.markdown_editor_blockquote()}
				onmousedown={preserveSelection}
				onclick={() => run(blockquoteActive ? lift : wrapIn(blockquote))}
				>{m.markdown_editor_blockquote()}</button
			>
			<button
				type="button"
				class:active={tableActive}
				disabled={disabled || tableActive}
				aria-pressed={tableActive}
				title={m.markdown_editor_insert_table()}
				onmousedown={preserveSelection}
				onclick={insertTable}>{m.markdown_editor_table()}</button
			>
			<button
				type="button"
				class:active={linkActive}
				{disabled}
				aria-pressed={linkActive}
				title={m.markdown_editor_link()}
				onmousedown={preserveSelection}
				onclick={openLinkDialog}>{m.markdown_editor_link()}</button
			>
			{#if linkActive}
				<span class="link-separator" aria-hidden="true">|</span>
				<button
					type="button"
					{disabled}
					title={m.markdown_editor_remove_link()}
					aria-label={m.markdown_editor_remove_link()}
					onmousedown={preserveSelection}
					onclick={removeLink}
				>
					<X size={14} />
				</button>
			{/if}
			<span class="separator" aria-hidden="true"></span>
			<button
				type="button"
				disabled={disabled || !canUndo}
				title={m.markdown_editor_undo()}
				aria-label={m.markdown_editor_undo()}
				onmousedown={preserveSelection}
				onclick={() => run(undo)}
			>
				<Undo2 size={16} />
			</button>
			<button
				type="button"
				disabled={disabled || !canRedo}
				title={m.markdown_editor_redo()}
				aria-label={m.markdown_editor_redo()}
				onmousedown={preserveSelection}
				onclick={() => run(redo)}
			>
				<Redo2 size={16} />
			</button>
		</div>
		{#if tableActive}
			<div class="toolbar-table" role="group" aria-label={m.markdown_editor_table_editing()}>
				<span class="toolbar-table-label">{m.markdown_editor_table()}</span>
				<button
					type="button"
					{disabled}
					title={m.markdown_editor_add_row()}
					onmousedown={preserveSelection}
					onclick={() => run(addRowAfter)}>{m.markdown_editor_add_row()}</button
				>
				<button
					type="button"
					{disabled}
					title={m.markdown_editor_add_column()}
					onmousedown={preserveSelection}
					onclick={() => run(addColumnAfter)}>{m.markdown_editor_add_column()}</button
				>
				<button
					type="button"
					{disabled}
					title={m.markdown_editor_delete_row()}
					onmousedown={preserveSelection}
					onclick={() => run(deleteRow)}>{m.markdown_editor_delete_row()}</button
				>
				<button
					type="button"
					{disabled}
					title={m.markdown_editor_delete_column()}
					onmousedown={preserveSelection}
					onclick={() => run(deleteColumn)}>{m.markdown_editor_delete_column()}</button
				>
				<button
					type="button"
					{disabled}
					class="destructive"
					title={m.markdown_editor_delete_table()}
					onmousedown={preserveSelection}
					onclick={() => run(deleteTable)}>{m.markdown_editor_delete_table()}</button
				>
			</div>
		{/if}
	</div>
	<div class="editor-surface" bind:this={editorElement}></div>
</div>

<Dialog.Root bind:open={linkDialogOpen} onOpenChange={handleLinkDialogOpenChange}>
	<Dialog.Content class="sm:max-w-md">
		<form class="flex flex-col gap-4" onsubmit={saveLink}>
			<Dialog.Header>
				<Dialog.Title>{m.markdown_editor_add_link()}</Dialog.Title>
				<Dialog.Description>{m.markdown_editor_add_link_description()}</Dialog.Description>
			</Dialog.Header>
			<div class="flex flex-col gap-2">
				<Label for="markdown-editor-link-url">{m.markdown_editor_url()}</Label>
				<Input
					id="markdown-editor-link-url"
					type="url"
					placeholder="https://example.com"
					bind:value={linkUrl}
				/>
			</div>
			<Dialog.Footer>
				{#if linkActive}
					<Button type="button" variant="destructive" onclick={removeLink}
						>{m.markdown_editor_remove_link()}</Button
					>
				{/if}
				<Button type="button" variant="outline" onclick={() => (linkDialogOpen = false)}>
					{m.markdown_editor_cancel()}
				</Button>
				<Button type="submit">{m.markdown_editor_apply_link()}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<style>
	.markdown-editor {
		color: var(--foreground);
		background: var(--background);
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		transition:
			box-shadow 120ms ease,
			border-color 120ms ease;
	}

	.markdown-editor:focus-within {
		border-color: var(--ring);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 20%, transparent);
	}

	.toolbar {
		display: flex;
		flex-direction: column;
		border-bottom: 1px solid var(--border);
	}

	.toolbar-primary,
	.toolbar-table {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
		padding: 0.375rem;
	}

	.toolbar-table {
		border-top: 1px solid var(--border);
		background: color-mix(in oklab, var(--muted) 60%, transparent);
	}

	.toolbar-table-label {
		padding: 0 0.375rem;
		font-size: 0.75rem;
		font-weight: 650;
		color: var(--muted-foreground);
	}

	.toolbar button,
	.toolbar select {
		height: 1.875rem;
		border: 1px solid transparent;
		border-radius: 0.25rem;
		background: transparent;
		padding: 0 0.5rem;
		font: inherit;
		font-size: 0.8125rem;
		color: inherit;
		cursor: pointer;
	}

	.toolbar button:hover:not(:disabled),
	.toolbar button.active,
	.toolbar select:hover {
		background: var(--accent);
		color: var(--accent-foreground);
	}

	.toolbar button.active {
		border-color: var(--border);
	}

	.toolbar button.destructive {
		color: var(--destructive);
	}

	.toolbar button.destructive:hover:not(:disabled) {
		background: color-mix(in oklab, var(--destructive) 12%, transparent);
		color: var(--destructive);
	}

	.toolbar button:focus-visible,
	.toolbar select:focus-visible {
		outline: 2px solid var(--ring);
		outline-offset: 1px;
	}

	.toolbar button:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.link-separator {
		color: var(--border);
		user-select: none;
	}

	.separator {
		align-self: stretch;
		width: 1px;
		margin: 0 0.125rem;
		background: var(--border);
	}

	.markdown-editor.disabled {
		background: var(--muted);
		opacity: 0.7;
	}

	.editor-surface :global(.ProseMirror) {
		min-height: var(--markdown-editor-min-height, 12rem);
		padding: 0.875rem 1rem;
		outline: none;
		line-height: 1.65;
		white-space: pre-wrap;
	}

	.editor-surface :global(.ProseMirror > :first-child) {
		margin-top: 0;
	}

	.editor-surface :global(.ProseMirror > :last-child) {
		margin-bottom: 0;
	}

	.editor-surface :global(h1),
	.editor-surface :global(h2),
	.editor-surface :global(h3) {
		margin: 1em 0 0.4em;
		font-weight: 650;
		line-height: 1.25;
	}

	.editor-surface :global(h1) {
		font-size: 1.75rem;
	}
	.editor-surface :global(h2) {
		font-size: 1.4rem;
	}
	.editor-surface :global(h3) {
		font-size: 1.15rem;
	}
	.editor-surface :global(p) {
		margin: 0.6em 0;
	}
	.editor-surface :global(ul),
	.editor-surface :global(ol) {
		margin: 0.6em 0;
		padding-left: 1.6rem;
	}
	.editor-surface :global(ul) {
		list-style: disc;
	}
	.editor-surface :global(ol) {
		list-style: decimal;
	}
	.editor-surface :global(blockquote) {
		margin: 0.75em 0;
		border-left: 3px solid var(--border);
		padding-left: 0.875rem;
		color: var(--muted-foreground);
	}
	.editor-surface :global(pre),
	.editor-surface :global(.markdown-raw-block) {
		margin: 0.75em 0;
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: 0.375rem;
		background: var(--muted);
		padding: 0.75rem;
		font-family: var(--font-mono);
		font-size: 0.8125rem;
		white-space: pre-wrap;
	}
	.editor-surface :global(code) {
		font-family: var(--font-mono);
	}
	.editor-surface :global(img) {
		max-width: 100%;
	}
	.editor-surface :global(.tableWrapper) {
		margin: 0.75em 0;
		overflow-x: auto;
	}
	.editor-surface :global(table) {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}
	.editor-surface :global(th),
	.editor-surface :global(td) {
		position: relative;
		min-width: 5rem;
		border: 1px solid var(--border);
		padding: 0.5rem 0.625rem;
		vertical-align: top;
	}
	.editor-surface :global(th) {
		background: var(--muted);
		font-weight: 650;
		text-align: left;
	}
	.editor-surface :global(th > :first-child),
	.editor-surface :global(td > :first-child) {
		margin-top: 0;
	}
	.editor-surface :global(th > :last-child),
	.editor-surface :global(td > :last-child) {
		margin-bottom: 0;
	}
	.editor-surface :global(.selectedCell::after) {
		position: absolute;
		inset: 0;
		z-index: 2;
		background: color-mix(in oklab, var(--primary) 14%, transparent);
		content: '';
		pointer-events: none;
	}
	.editor-surface :global(a) {
		color: var(--primary);
		text-decoration: underline;
	}
</style>
