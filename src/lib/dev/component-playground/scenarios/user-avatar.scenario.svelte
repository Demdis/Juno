<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'user-avatar',
		title: 'User avatar',
		group: 'Identity',
		description: 'Deterministic fallback, uploaded picture, and modifiable user-avatar states.',
		states: [
			{ id: 'fallback', label: 'Generated fallback' },
			{ id: 'picture', label: 'Uploaded picture' },
			{ id: 'modifiable', label: 'Modifiable' }
		]
	} satisfies ScenarioDefinition;

	const picture =
		'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%232563eb"/%3E%3Ccircle cx="50" cy="39" r="18" fill="white"/%3E%3Cpath d="M18 94c4-22 17-33 32-33s28 11 32 33" fill="white"/%3E%3C/svg%3E';
</script>

<script lang="ts">
	import UserAvatar from '$lib/components/user-avatar.svelte';

	let { state }: { state: string } = $props();
</script>

<div class="flex h-full items-center justify-center">
	<UserAvatar
		seed="ada@example.com"
		image={state === 'picture' ? picture : null}
		isModifiable={state === 'modifiable'}
		class="size-20"
	/>
</div>
