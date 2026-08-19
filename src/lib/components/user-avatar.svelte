<script lang="ts">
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
		maxBytes,
		accept,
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
		maxBytes?: number;
		accept?: string;
		disabled?: boolean;
		onchange?: (selection: ImageSelection) => void;
	} = $props();
</script>

{#if isModifiable}
	<AvatarUpload
		{name}
		{label}
		value={image}
		alt=""
		shape="circle"
		{generatedImages}
		{maxBytes}
		{accept}
		{disabled}
		class={className}
		{imageClass}
		{onchange}
	>
		{#snippet fallbackContent()}
			<BlobAvatar {seed} class="size-full" />
		{/snippet}
	</AvatarUpload>
{:else if image}
	<Avatar.Root class={className}>
		<Avatar.Image src={image} alt="" class={imageClass} />
	</Avatar.Root>
{:else}
	<span class={cn('inline-flex shrink-0 overflow-visible [&>svg]:!size-full', className)}>
		<BlobAvatar {seed} />
	</span>
{/if}
