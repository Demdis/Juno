<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'avatar-upload',
		title: 'Avatar upload',
		group: 'Forms',
		description: 'Local fixtures for empty, populated, generated, and disabled avatar states.',
		states: [
			{ id: 'empty', label: 'Empty' },
			{ id: 'existing', label: 'Existing image' },
			{ id: 'generated', label: 'Generated choices' },
			{ id: 'square', label: 'Square logo' },
			{ id: 'disabled', label: 'Disabled' }
		]
	} satisfies ScenarioDefinition;

	const existingImage =
		'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%232563eb"/%3E%3Ccircle cx="50" cy="39" r="18" fill="white"/%3E%3Cpath d="M18 94c4-22 17-33 32-33s28 11 32 33" fill="white"/%3E%3C/svg%3E';
	const generatedImage =
		'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%237c3aed"/%3E%3Cpath d="M20 76 50 18l30 58z" fill="%23f5f3ff"/%3E%3C/svg%3E';
</script>

<script lang="ts">
	import AvatarUpload from '$lib/components/avatar-upload.svelte';

	let { state }: { state: string } = $props();
	const hasImage = $derived(state !== 'empty');
	const generatedImages = $derived(
		state === 'generated' ? [{ url: generatedImage, alt: 'Generated geometric avatar' }] : []
	);
</script>

<div class="flex h-full items-center justify-center">
	<div class="rounded-xl border bg-background p-8 shadow-sm">
		<AvatarUpload
			label={state === 'square' ? 'Organization logo' : 'Profile picture'}
			value={hasImage ? existingImage : null}
			alt="Example profile"
			fallback="JD"
			shape={state === 'square' ? 'square' : 'circle'}
			{generatedImages}
			disabled={state === 'disabled'}
		/>
	</div>
</div>
