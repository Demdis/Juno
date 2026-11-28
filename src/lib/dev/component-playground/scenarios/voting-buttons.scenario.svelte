<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('voting-buttons');
</script>

<script lang="ts">
	import PreviewSection from '../preview-section.svelte';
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

<PreviewSection id="actions">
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
</PreviewSection>
