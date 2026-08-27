<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import { cn } from '$lib/utils';
	import ImageUpIcon from '@lucide/svelte/icons/image-up';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { onDestroy } from 'svelte';

	let {
		name = 'coverImage',
		label,
		hint,
		value = null,
		alt = '',
		maxBytes = 2 * 1024 * 1024,
		accept = 'image/png,image/jpeg,image/webp',
		disabled = false,
		class: className
	}: {
		name?: string;
		label: string;
		hint?: string;
		value?: string | null;
		alt?: string;
		maxBytes?: number;
		accept?: string;
		disabled?: boolean;
		class?: string;
	} = $props();

	let input = $state<HTMLInputElement | null>(null);
	let action = $state<'keep' | 'upload' | 'delete'>('keep');
	let previewUrl = $state<string | null>(null);
	let error = $state<string | null>(null);

	const displayedImage = $derived(previewUrl ?? (action === 'delete' ? null : value));
	const hasImage = $derived(Boolean(displayedImage));

	onDestroy(() => {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
	});

	function clearUpload() {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		previewUrl = null;
		if (input) input.value = '';
	}

	function selectFile(event: Event) {
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			error = m.common_image_choose_file();
			(event.currentTarget as HTMLInputElement).value = '';
			return;
		}
		if (file.size > maxBytes) {
			error = m.common_image_too_large({ maxSize: Math.round(maxBytes / 1024 / 1024) });
			(event.currentTarget as HTMLInputElement).value = '';
			return;
		}

		if (previewUrl) URL.revokeObjectURL(previewUrl);
		previewUrl = URL.createObjectURL(file);
		action = 'upload';
		error = null;
	}

	function deleteImage() {
		clearUpload();
		action = 'delete';
		error = null;
	}
</script>

<div class={cn('grid gap-1.5 text-sm font-medium', className)} data-slot="cover-image-upload">
	<span>{label}</span>
	{#if hint}
		<span class="text-xs font-normal text-muted-foreground">{hint}</span>
	{/if}

	<button
		type="button"
		class="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-xl border bg-muted/40 text-muted-foreground transition-colors hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
		aria-label={m.common_image_upload({ label: label.toLocaleLowerCase() })}
		{disabled}
		onclick={() => input?.click()}
	>
		{#if displayedImage}
			<img src={displayedImage} {alt} class="size-full object-cover" />
		{:else}
			<span class="flex flex-col items-center gap-2 text-sm font-normal">
				<ImageUpIcon class="size-6" />
				{m.common_image_upload_new()}
			</span>
		{/if}
	</button>

	{#if hasImage}
		<Button
			type="button"
			variant="outline"
			size="sm"
			class="w-fit"
			{disabled}
			onclick={deleteImage}
		>
			<Trash2Icon />
			{m.common_image_delete()}
		</Button>
	{/if}

	<Input
		bind:ref={input}
		class="hidden"
		type="file"
		{name}
		{accept}
		aria-label={m.common_image_upload({ label: label.toLocaleLowerCase() })}
		{disabled}
		onchange={selectFile}
	/>
	<input type="hidden" name={`${name}Action`} value={action} />

	{#if error}
		<p class="text-sm font-normal text-destructive" role="alert">{error}</p>
	{/if}
</div>
