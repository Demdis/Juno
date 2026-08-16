<script lang="ts">
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Save from '@lucide/svelte/icons/save';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import MarkdownEditor from './markdown-editor.svelte';

	interface Props {
		value?: string;
		savedValue: string;
		dirty?: boolean;
		disabled?: boolean;
		saving?: boolean;
		error?: string | null;
		saveDisabled?: boolean;
		maxLength?: number;
		minHeight?: string;
		ariaLabel?: string;
		statusText?: string;
		resetLabel?: string;
		saveLabel?: string;
		onSave: (value: string) => void | Promise<void>;
		onReset?: () => void;
	}

	let {
		value = $bindable(''),
		savedValue,
		dirty: dirtyOverride,
		disabled = false,
		saving = false,
		error = null,
		saveDisabled = false,
		maxLength,
		minHeight,
		ariaLabel,
		statusText = m.markdown_editor_unsaved_changes(),
		resetLabel = m.markdown_editor_reset(),
		saveLabel = m.markdown_editor_save(),
		onSave,
		onReset
	}: Props = $props();

	const dirty = $derived(dirtyOverride ?? value !== savedValue);

	function reset(): void {
		value = savedValue;
		onReset?.();
	}
</script>

<div class="relative mx-auto flex w-full max-w-3xl flex-col pb-16">
	<MarkdownEditor {disabled} {maxLength} {minHeight} {ariaLabel} bind:value />

	{#if !disabled && (dirty || error)}
		<div class="pointer-events-none sticky bottom-4 z-10 mt-4 flex justify-center px-4">
			<div
				class="bg-background/95 pointer-events-auto flex max-w-full items-center gap-2 rounded-full border p-1.5 shadow-lg backdrop-blur"
			>
				{#if error}
					<p class="text-destructive max-w-64 truncate px-2 text-xs" title={error}>
						{error}
					</p>
				{:else}
					<p class="text-muted-foreground hidden px-2 text-xs sm:block">
						{statusText}
					</p>
				{/if}
				<Button type="button" variant="outline" size="sm" disabled={saving} onclick={reset}>
					<RotateCcw data-icon="inline-start" />
					{resetLabel}
				</Button>
				<Button
					type="button"
					size="sm"
					disabled={saving || saveDisabled || !dirty}
					onclick={() => onSave(value)}
				>
					{#if saving}
						<LoaderCircle data-icon="inline-start" class="animate-spin" />
					{:else}
						<Save data-icon="inline-start" />
					{/if}
					{saving ? m.markdown_editor_saving() : saveLabel}
				</Button>
			</div>
		</div>
	{/if}
</div>
