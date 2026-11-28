<script lang="ts" module>
	export interface GeneratedImage {
		url: string;
		alt?: string;
	}

	export type ImageSelection =
		| { kind: 'keep'; url: string | null }
		| { kind: 'upload'; file: File }
		| { kind: 'delete' }
		| { kind: 'generated'; image: GeneratedImage }
		| { kind: 'regenerate' };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import { cn } from '$lib/utils';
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
		fallbackContent,
		shape = 'circle',
		generatedImages = [],
		allowRegenerate = false,
		maxBytes = 2 * 1024 * 1024,
		accept = 'image/png,image/jpeg,image/webp,image/svg+xml',
		disabled = false,
		class: className,
		imageClass,
		onchange
	}: {
		name?: string;
		label?: string;
		value?: string | null;
		alt?: string;
		fallback?: string;
		fallbackContent?: Snippet;
		shape?: 'circle' | 'square';
		generatedImages?: GeneratedImage[];
		allowRegenerate?: boolean;
		maxBytes?: number;
		accept?: string;
		disabled?: boolean;
		class?: string;
		imageClass?: string;
		onchange?: (selection: ImageSelection) => void;
	} = $props();

	let input = $state<HTMLInputElement | null>(null);
	let action = $state<'keep' | 'upload' | 'delete' | 'generated' | 'regenerate'>('keep');
	const canRegenerate = $derived(allowRegenerate || generatedImages.length > 0);
	let previewUrl = $state<string | null>(null);
	let generatedImage = $state<GeneratedImage | null>(null);
	let error = $state<string | null>(null);

	const displayedImage = $derived(
		previewUrl ??
			generatedImage?.url ??
			(action === 'delete' || action === 'regenerate' ? null : value)
	);
	const hasImage = $derived(Boolean(displayedImage));
	const showFramelessFallback = $derived(!hasImage && Boolean(fallbackContent));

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
		if (!canRegenerate) return;
		clearUpload();
		error = null;
		if (!generatedImages.length) {
			generatedImage = null;
			action = 'regenerate';
			onchange?.({ kind: 'regenerate' });
			return;
		}
		const choices = generatedImages.filter((image) => image.url !== generatedImage?.url);
		generatedImage = choices[Math.floor(Math.random() * choices.length)] ?? generatedImages[0];
		action = 'generated';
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
					class={cn(
						'group relative size-20 p-0',
						showFramelessFallback
							? 'rounded-none bg-transparent hover:bg-transparent'
							: shape === 'circle'
								? 'rounded-full'
								: 'rounded-xl',
						className
					)}
					aria-label={m.common_image_change({ label: label.toLocaleLowerCase() })}
					{disabled}
				>
					{#key displayedImage}
						{#if displayedImage}
							<Avatar.Root
								class={cn(
									shape === 'circle'
										? 'size-full rounded-full bg-muted'
										: 'size-full rounded-xl bg-muted'
								)}
							>
								<Avatar.Image
									src={displayedImage}
									{alt}
									class={cn(
										shape === 'circle' ? 'rounded-full object-cover' : 'rounded-xl object-cover',
										imageClass
									)}
								/>
							</Avatar.Root>
						{:else if fallbackContent}
							<span class="block size-full [&>svg]:!size-full">
								{@render fallbackContent()}
							</span>
						{:else}
							<Avatar.Root
								class={cn(
									shape === 'circle'
										? 'size-full rounded-full bg-muted'
										: 'size-full rounded-xl bg-muted'
								)}
							>
								<Avatar.Fallback
									class={shape === 'circle'
										? 'rounded-full text-lg font-semibold'
										: 'rounded-xl text-lg font-semibold'}
								>
									{fallback}
								</Avatar.Fallback>
							</Avatar.Root>
						{/if}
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
				{m.common_image_upload_new()}
			</DropdownMenu.Item>
			{#if canRegenerate}
				<DropdownMenu.Item onclick={regenerateImage}>
					<RefreshCwIcon />
					{m.common_image_regenerate()}
				</DropdownMenu.Item>
			{/if}
			{#if hasImage}
				<DropdownMenu.Separator />
				<DropdownMenu.Item variant="destructive" onclick={deleteImage}>
					<Trash2Icon />
					{m.common_image_delete()}
				</DropdownMenu.Item>
			{/if}
		</DropdownMenu.Content>
	</DropdownMenu.Root>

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
	<input type="hidden" name={`${name}GeneratedUrl`} value={generatedImage?.url ?? ''} />

	{#if error}
		<p class="max-w-56 text-sm text-destructive" role="alert">{error}</p>
	{/if}
</div>
