<script lang="ts">
	import { createAvatarSeed } from '$lib/avatar/seed';
	import AvatarUpload, {
		type GeneratedImage,
		type ImageSelection
	} from '$lib/components/avatar-upload.svelte';
	import BlobAvatar from '$lib/components/blob-avatar.svelte';
	import * as Avatar from '$lib/components/ui/avatar';
	import { cn } from '$lib/utils';

	let {
		seed,
		image,
		isModifiable = false,
		class: className,
		imageClass,
		name = 'avatar',
		label = 'Picture',
		generatedImages = [],
		allowRegenerate = true,
		maxBytes,
		accept = 'image/png,image/jpeg,image/webp',
		disabled = false,
		onchange
	}: {
		seed: string;
		image?: string | null;
		isModifiable?: boolean;
		class?: string;
		imageClass?: string;
		name?: string;
		label?: string;
		generatedImages?: GeneratedImage[];
		allowRegenerate?: boolean;
		maxBytes?: number;
		accept?: string;
		disabled?: boolean;
		onchange?: (selection: ImageSelection) => void;
	} = $props();

	let regeneratedSeed = $state<string | null>(null);
	const displaySeed = $derived(regeneratedSeed ?? seed);

	function handleChange(selection: ImageSelection) {
		if (selection.kind === 'regenerate') {
			regeneratedSeed = createAvatarSeed();
		}
		onchange?.(selection);
	}
</script>

{#if isModifiable}
	<AvatarUpload
		{name}
		{label}
		value={image}
		alt=""
		shape="circle"
		{generatedImages}
		{allowRegenerate}
		{maxBytes}
		{accept}
		{disabled}
		class={className}
		{imageClass}
		onchange={handleChange}
	>
		{#snippet fallbackContent()}
			<BlobAvatar seed={displaySeed} class="size-full" />
		{/snippet}
	</AvatarUpload>
	{#if regeneratedSeed}
		<input type="hidden" name="avatarSeed" value={regeneratedSeed} />
	{/if}
{:else if image}
	<Avatar.Root class={className}>
		<Avatar.Image src={image} alt="" class={imageClass} />
	</Avatar.Root>
{:else}
	<span class={cn('inline-flex shrink-0 overflow-visible [&>svg]:!size-full', className)}>
		<BlobAvatar {seed} />
	</span>
{/if}
