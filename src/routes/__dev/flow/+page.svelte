<script lang="ts">
	import { untrack } from 'svelte';
	import { ConversationVotingShell } from '$lib/components/voting';
	import { Button } from '$lib/components/ui/button';
	import type {
		ConversationCard,
		ConversationVotingState,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';

	const conversation = { id: 'transition-preview', title: 'Voting transition preview' };
	const clusterResult = {
		status: 'unavailable' as const,
		message: 'No cluster result is needed for this animation preview.'
	};

	function activeState(
		card: ConversationCard,
		progress: { completed: number; target: number; available: number }
	): ConversationVotingState {
		return { status: 'active', conversation, progress, clusterResult, card };
	}

	const portrait =
		'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%232563eb"/%3E%3Ccircle cx="50" cy="39" r="18" fill="white"/%3E%3Cpath d="M18 94c4-22 17-33 32-33s28 11 32 33" fill="white"/%3E%3C/svg%3E';

	const scenarios = [
		{
			id: 'avatar-fallback-image',
			label: 'Generated avatar ↔ uploaded picture',
			description: 'Compares a statement with only the generated blob against one with a photo.',
			states: () => [
				activeState(
					{
						kind: 'statement',
						cardInstanceId: 'statement-generated-avatar',
						statement: {
							text: 'Local journalism deserves stronger public support.',
							attribution: 'A community participant'
						}
					},
					{ completed: 3, target: 8, available: 16 }
				),
				activeState(
					{
						kind: 'statement',
						cardInstanceId: 'statement-uploaded-avatar',
						statement: {
							text: 'Local journalism deserves stronger public support.',
							attribution: 'Maya Chen',
							avatarUrl: portrait
						}
					},
					{ completed: 4, target: 8, available: 16 }
				)
			]
		},
		{
			id: 'short-long',
			label: 'Short ↔ long statement',
			description: 'Tests card-height changes, word reveal, progress, and button positioning.',
			states: () => [
				activeState(
					{
						kind: 'statement',
						cardInstanceId: 'short-statement',
						statement: {
							text: 'Local journalism deserves stronger public support.',
							attribution: 'A community participant'
						}
					},
					{ completed: 3, target: 8, available: 16 }
				),
				activeState(
					{
						kind: 'statement',
						cardInstanceId: 'long-statement',
						statement: {
							text: 'Communities should have more independent spaces where people with very different political experiences can meet, understand why they disagree, and still participate constructively in decisions that affect their shared future.',
							attribution: 'A community participant'
						}
					},
					{ completed: 4, target: 8, available: 16 }
				)
			]
		},
		{
			id: 'statement-text',
			label: 'Statement ↔ text card',
			description: 'Tests the transition between three voting actions and one Continue action.',
			states: () => [
				activeState(
					{
						kind: 'statement',
						cardInstanceId: 'statement-before-text',
						statement: {
							text: 'Public institutions should explain important decisions more clearly.',
							attribution: 'A community participant'
						}
					},
					{ completed: 7, target: 8, available: 16 }
				),
				activeState(
					{
						kind: 'text',
						cardInstanceId: 'information-after-statement',
						title: 'You have completed the first voting stage',
						body: 'We now have enough responses to begin comparing your perspective with the wider conversation.'
					},
					{ completed: 8, target: 8, available: 16 }
				)
			]
		},
		{
			id: 'custom-custom',
			label: 'Custom card ↔ custom card',
			description: 'Tests the card-level transition between two custom input components.',
			states: () => [
				activeState(
					{
						kind: 'single-select',
						cardInstanceId: 'custom-single-select',
						prompt: 'Which area best describes where you live?',
						required: false,
						options: [
							{ value: 'city', label: 'A large city' },
							{ value: 'town', label: 'A town or suburb' },
							{ value: 'rural', label: 'A village or rural area' }
						]
					},
					{ completed: 8, target: 8, available: 16 }
				),
				activeState(
					{
						kind: 'short-text',
						cardInstanceId: 'custom-short-text',
						prompt: 'What would make it easier to participate in local decisions?',
						label: 'Your suggestion',
						placeholder: 'Share a short idea',
						hint: 'Keep it concise.',
						maxLength: 160,
						required: false
					},
					{ completed: 8, target: 8, available: 16 }
				)
			]
		},
		{
			id: 'statement-cluster',
			label: 'Statement ↔ cluster result',
			description: 'Tests the first-stage result transition and the three-to-one action change.',
			states: () => [
				activeState(
					{
						kind: 'statement',
						cardInstanceId: 'statement-before-cluster',
						statement: {
							text: 'Trust grows when residents can directly participate in local decisions.',
							attribution: 'A community participant'
						}
					},
					{ completed: 7, target: 8, available: 16 }
				),
				activeState(
					{
						kind: 'cluster-result',
						cardInstanceId: 'cluster-result-preview',
						title: 'See where you fit in the conversation',
						body: 'Your opinion group will appear here when processing is complete.'
					},
					{ completed: 8, target: 8, available: 16 }
				)
			]
		}
	] as const;

	let selectedScenarioId = $state<(typeof scenarios)[number]['id']>('avatar-fallback-image');
	let step = $state(0);
	const selectedScenario = $derived(
		scenarios.find((scenario) => scenario.id === selectedScenarioId) ?? scenarios[0]
	);
	let conversationState = $state(untrack(() => selectedScenario.states()[0]));

	function resetPreview() {
		step = 0;
		conversationState = selectedScenario.states()[0];
	}

	function selectScenario(event: Event) {
		selectedScenarioId = (event.currentTarget as HTMLSelectElement)
			.value as typeof selectedScenarioId;
		resetPreview();
	}

	async function submit(): Promise<SubmitConversationCardResult> {
		const states = selectedScenario.states();
		step = (step + 1) % states.length;
		return { state: states[step], disposition: 'accepted' };
	}
</script>

<svelte:head>
	<title>Voting flow transitions · Development · Juno</title>
</svelte:head>

<div class="min-h-screen bg-[#f7f7f5] text-foreground">
	<aside
		class="fixed top-4 right-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border bg-background/95 p-4 shadow-lg backdrop-blur"
		aria-label="Transition preview controls"
	>
		<p class="text-xs font-bold tracking-[0.1em] text-destructive uppercase">Development only</p>
		<label for="flow-scenario" class="mt-2 block text-sm font-semibold">Transition</label>
		<select
			id="flow-scenario"
			class="mt-1 h-10 w-full cursor-pointer rounded-lg border bg-background px-3 text-sm"
			value={selectedScenarioId}
			onchange={selectScenario}
		>
			{#each scenarios as scenario (scenario.id)}
				<option value={scenario.id}>{scenario.label}</option>
			{/each}
		</select>
		<p class="mt-2 text-xs leading-5 text-muted-foreground">{selectedScenario.description}</p>
		<div class="mt-3 flex items-center justify-between gap-3">
			<p class="text-xs font-medium">State {step + 1} of {selectedScenario.states().length}</p>
			<Button variant="outline" size="sm" onclick={resetPreview}>Reset to first</Button>
		</div>
	</aside>

	<main class="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center px-4 py-16 sm:px-8">
		<div class="mb-8 w-full max-w-[600px] text-center">
			<p class="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
				Transition laboratory
			</p>
			<h1 class="mt-2 text-3xl font-semibold tracking-tight">Voting flow</h1>
			<p class="mt-2 text-sm text-muted-foreground">
				Use any response button to toggle repeatedly between the two states.
			</p>
		</div>

		<ConversationVotingShell bind:state={conversationState} onsubmit={submit} />
	</main>
</div>
