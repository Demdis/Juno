<script lang="ts">
	import { MarkdownEditor } from '$lib/components/markdown';

	let {
		name,
		label,
		value = $bindable(''),
		required = false,
		disabled = false,
		maxLength,
		minHeight = '6rem'
	}: {
		name: string;
		label: string;
		value?: string;
		required?: boolean;
		disabled?: boolean;
		maxLength: number;
		minHeight?: string;
	} = $props();

	let fieldElement: HTMLDivElement;
	const focusEditor = () =>
		fieldElement?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();
</script>

<div class="grid gap-1.5 text-sm" bind:this={fieldElement}>
	<span class="font-medium">{label}</span>
	<input type="hidden" {name} {value} />
	{#if required}
		<!-- Contenteditable has no native required validation; keep a nameless proxy, not a second submitted value. -->
		<textarea
			class="sr-only"
			tabindex="-1"
			aria-hidden="true"
			value={value.trim()}
			required
			{disabled}
			onfocus={focusEditor}></textarea>
	{/if}
	<MarkdownEditor bind:value {disabled} {maxLength} {minHeight} ariaLabel={label} />
</div>
