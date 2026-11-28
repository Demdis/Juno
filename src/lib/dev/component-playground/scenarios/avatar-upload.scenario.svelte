<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('avatar-upload');

	const existingImage =
		'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%232563eb"/%3E%3Ccircle cx="50" cy="39" r="18" fill="white"/%3E%3Cpath d="M18 94c4-22 17-33 32-33s28 11 32 33" fill="white"/%3E%3C/svg%3E';
	const generatedImage =
		'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%237c3aed"/%3E%3Cpath d="M20 76 50 18l30 58z" fill="%23f5f3ff"/%3E%3C/svg%3E';
</script>

<script lang="ts">
	import AvatarUpload from '$lib/components/avatar-upload.svelte';
	import PreviewSection from '../preview-section.svelte';
	import { Button } from '$lib/components/ui/button';

	let { state: scenarioState }: { state: string } = $props();
	let revision = $state(0);
	const hasImage = $derived(scenarioState !== 'empty');
	const generatedImages = $derived(
		scenarioState === 'generated'
			? [{ url: generatedImage, alt: 'Generated geometric avatar' }]
			: []
	);
</script>

<div class="flex h-full items-center justify-center">
	<div class="rounded-xl border bg-background p-8 shadow-sm">
		<PreviewSection id="avatar" center>
			{#key revision}
				<AvatarUpload
					label={scenarioState === 'square' ? 'Organization logo' : 'Profile picture'}
					value={hasImage ? existingImage : null}
					alt="Example profile"
					fallback="JD"
					shape={scenarioState === 'square' ? 'square' : 'circle'}
					{generatedImages}
					disabled={scenarioState === 'disabled'}
				/>
			{/key}
		</PreviewSection>
		<div class="mt-4">
			<Button variant="outline" data-preview-action="reset-avatar" onclick={() => revision++}
				>Reset fixture</Button
			>
		</div>
	</div>
</div>
