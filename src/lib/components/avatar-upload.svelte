<script lang="ts" module>
	export interface GeneratedImage {
		url: string;
		alt?: string;
	}

	export type ImageSelection =
		| { kind: 'keep'; url: string | null }
		| { kind: 'upload'; file: File }
		| { kind: 'delete' }
		| { kind: 'generated'; image: GeneratedImage };
</script>

<script lang="ts">
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { Input } from '$lib/components/ui/input';
	import CameraIcon from '@lucide/svelte/icons/camera';
	import ImageUpIcon from '@lucide/svelte/icons/image-up';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';

	let {
		name = 'avatar',
		label = 'Picture',
		value = null,
		alt = '',
		fallback = '?',
		shape = 'circle',
		generatedImages = [],
		maxBytes = 2 * 1024 * 1024,
		disabled = false,
		onchange
	}: {
		name?: string;
		label?: string;
		value?: string | null;
		alt?: string;
		fallback?: string;
		shape?: 'circle' | 'square';
		generatedImages?: GeneratedImage[];
		maxBytes?: number;
		disabled?: boolean;
		onchange?: (selection: ImageSelection) => void;
	} = $props();

	let input = $state<HTMLInputElement | null>(null);
	let action = $state<'keep' | 'upload' | 'delete' | 'generated'>('keep');
	let previewUrl = $state<string | null>(null);
	let generatedImage = $state<GeneratedImage | null>(null);
	let error = $state<string | null>(null);

	const displayedImage = $derived(
		previewUrl ?? generatedImage?.url ?? (action === 'delete' ? null : value)
	);
	const hasImage = $derived(Boolean(displayedImage));

	$effect(() => {
		return () => {
			if (previewUrl) URL.revokeObjectURL(previewUrl);
		};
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
			error = 'Choose an image file.';
			(event.currentTarget as HTMLInputElement).value = '';
			return;
		}
		if (file.size > maxBytes) {
			error = `Image must be smaller than ${Math.round(maxBytes / 1024 / 1024)} MB.`;
			(event.currentTarget as HTMLInputElement).value = '';
			return;
		}

		if (previewUrl) URL.revokeObjectURL(previewUrl);
		previewUrl = URL.createObjectURL(file);
		generatedImage = null;
		action = 'upload';
		error = null;
		onchange?.({ kind: 'upload', file });
	}

	function deleteImage() {
		clearUpload();
		generatedImage = null;
		action = 'delete';
		error = null;
		onchange?.({ kind: 'delete' });
	}

	function regenerateImage() {
		if (!generatedImages.length) return;
		clearUpload();
		const choices = generatedImages.filter((image) => image.url !== generatedImage?.url);
		generatedImage = choices[Math.floor(Math.random() * choices.length)] ?? generatedImages[0];
		action = 'generated';
		error = null;
		onchange?.({ kind: 'generated', image: generatedImage });
	}
</script>

<div class="grid w-fit gap-2" data-slot="avatar-upload">
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					type="button"
					variant="ghost"
					class={shape === 'circle'
						? 'group relative size-20 rounded-full p-0'
						: 'group relative size-20 rounded-xl p-0'}
					aria-label={`Change ${label.toLowerCase()}`}
					{disabled}
				>
					{#key displayedImage}
						<Avatar.Root
							class={shape === 'circle'
								? 'size-20 rounded-full border bg-muted'
								: 'size-20 rounded-xl border bg-muted'}
						>
							{#if displayedImage}
								<Avatar.Image
									src={displayedImage}
									{alt}
									class={shape === 'circle'
										? 'rounded-full object-cover'
										: 'rounded-xl object-cover'}
								/>
							{/if}
							<Avatar.Fallback
								class={shape === 'circle'
									? 'rounded-full text-lg font-semibold'
									: 'rounded-xl text-lg font-semibold'}>{fallback}</Avatar.Fallback
							>
						</Avatar.Root>
					{/key}
					<span
						class={shape === 'circle'
							? 'absolute right-0 bottom-0 flex size-7 items-center justify-center rounded-full border bg-background shadow-sm'
							: 'absolute right-1 bottom-1 flex size-7 items-center justify-center rounded-md border bg-background shadow-sm'}
					>
						<CameraIcon class="size-3.5" />
					</span>
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="w-48">
			<DropdownMenu.Label>{label}</DropdownMenu.Label>
			<DropdownMenu.Separator />
			<DropdownMenu.Item onclick={() => input?.click()}>
				<ImageUpIcon />
				Upload new
			</DropdownMenu.Item>
			{#if generatedImages.length}
				<DropdownMenu.Item onclick={regenerateImage}>
					<RefreshCwIcon />
					Regenerate
				</DropdownMenu.Item>
			{/if}
			{#if hasImage}
				<DropdownMenu.Separator />
				<DropdownMenu.Item variant="destructive" onclick={deleteImage}>
					<Trash2Icon />
					Delete
				</DropdownMenu.Item>
			{/if}
		</DropdownMenu.Content>
	</DropdownMenu.Root>

	<Input
		bind:ref={input}
		class="hidden"
		type="file"
		{name}
		accept="image/png,image/jpeg,image/webp,image/svg+xml"
		aria-label={`Upload ${label.toLowerCase()}`}
		{disabled}
		onchange={selectFile}
	/>
	<input type="hidden" name={`${name}Action`} value={action} />
	<input type="hidden" name={`${name}GeneratedUrl`} value={generatedImage?.url ?? ''} />

	{#if error}
		<p class="max-w-56 text-sm text-destructive" role="alert">{error}</p>
	{/if}
</div>
