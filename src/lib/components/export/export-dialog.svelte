<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import type { Snippet } from 'svelte';
	import { downloadElementPng } from './download-png';

	let {
		open = $bindable(false),
		title = 'Export',
		description,
		getFilename,
		exportLabel = 'Export PNG',
		cancelLabel = 'Cancel',
		class: className,
		captureClass,
		controls,
		content
	}: {
		open?: boolean;
		title?: string;
		description?: string;
		getFilename?: () => string;
		exportLabel?: string;
		cancelLabel?: string;
		class?: string;
		captureClass?: string;
		controls?: Snippet;
		content?: Snippet;
	} = $props();

	let captureRoot: HTMLElement | undefined = $state();
	let exporting = $state(false);
	let error = $state<string | null>(null);

	async function exportPng() {
		if (!captureRoot || exporting) return;
		exporting = true;
		error = null;
		try {
			await downloadElementPng(captureRoot, getFilename);
		} catch {
			error = 'Could not create the image. Try again.';
		} finally {
			exporting = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class={className ?? 'sm:max-w-3xl'}
		showCloseButton={!exporting}
		onEscapeKeydown={(event) => {
			if (exporting) event.preventDefault();
		}}
		onInteractOutside={(event) => {
			if (exporting) event.preventDefault();
		}}
	>
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
			{#if description}
				<Dialog.Description>{description}</Dialog.Description>
			{/if}
		</Dialog.Header>

		{#if controls}
			<div data-slot="export-dialog-controls" class="grid gap-3 rounded-xl border bg-muted/30 p-4">
				{@render controls()}
			</div>
		{/if}

		<div
			bind:this={captureRoot}
			data-slot="export-capture"
			class={captureClass ?? 'overflow-hidden rounded-2xl border bg-card text-card-foreground'}
		>
			{#if content}
				{@render content()}
			{/if}
		</div>

		{#if error}
			<p class="text-sm text-destructive" role="alert">{error}</p>
		{/if}

		<Dialog.Footer>
			<Button variant="outline" disabled={exporting} onclick={() => (open = false)}>
				{cancelLabel}
			</Button>
			<Button disabled={exporting} aria-busy={exporting} onclick={() => void exportPng()}>
				{exporting ? 'Exporting…' : exportLabel}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
