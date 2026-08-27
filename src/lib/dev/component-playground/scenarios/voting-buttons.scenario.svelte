<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'voting-buttons',
		title: 'Voting buttons',
		group: 'Voting',
		description: 'Voting actions across their default, selected, disabled, and customized states.',
		states: [
			{ id: 'default', label: 'Default' },
			{ id: 'selected', label: 'Selected' },
			{ id: 'disabled', label: 'Disabled' },
			{ id: 'custom-labels', label: 'Custom labels' },
			{ id: 'without-icons', label: 'Without icons' }
		]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import VotingActionButton, {
		type VotingAction,
		type VotingActionColor
	} from '$lib/components/voting/voting-action-button.svelte';

	let { state }: { state: string } = $props();

	const actions = ['agree', 'skip', 'disagree', 'continue'] as const satisfies VotingAction[];
	const colors: Record<(typeof actions)[number], VotingActionColor> = {
		disagree: 'red',
		skip: 'neutral',
		agree: 'teal',
		continue: 'green'
	};
	const customLabels: Record<(typeof actions)[number], string> = {
		disagree: 'Not for me',
		skip: 'Unsure',
		agree: 'That fits',
		continue: 'Next question'
	};
</script>

<div class="flex h-full w-full items-center justify-center overflow-auto bg-muted/30 p-8">
	<div class="flex max-w-3xl flex-wrap items-center justify-center gap-4">
		{#each actions as action (action)}
			<VotingActionButton
				{action}
				color={colors[action]}
				selected={state === 'selected' && action !== 'continue'}
				disabled={state === 'disabled'}
				label={state === 'custom-labels' ? customLabels[action] : undefined}
				icon={state === 'without-icons' ? null : undefined}
			/>
		{/each}
	</div>
</div>
