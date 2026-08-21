<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'conversation-flow',
		title: 'Conversation flow',
		group: 'Voting',
		description:
			'Server-driven conversation states with deterministic local remote-function fixtures.',
		states: [
			{ id: 'active', label: 'Active flow' },
			{ id: 'information', label: 'Information' },
			{ id: 'sign-in', label: 'Sign in' },
			{ id: 'cluster-processing', label: 'Cluster result · processing' },
			{ id: 'cluster-ready', label: 'Cluster result · ready' },
			{ id: 'completed', label: 'Completed' },
			{ id: 'rate-limited', label: 'Rate limited' },
			{ id: 'spam-protection', label: 'Spam protection' }
		]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { ConversationVotingShell } from '$lib/components/voting';
	import type {
		CardSubmission,
		ConversationVotingState,
		ParticipantClusterResult,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';

	let { state: scenarioState }: { state: string } = $props();

	const summary = { id: 'conversation-demo', title: 'Media and democracy' };
	const unavailableResult: ParticipantClusterResult = { status: 'unavailable' };
	const processingResult: ParticipantClusterResult = {
		status: 'processing',
		requestedVoteVersion: 148,
		message: 'We are comparing your responses with the conversation as it stands now.'
	};
	const readyResult: ParticipantClusterResult = {
		status: 'ready',
		voteVersion: 148,
		generatedAt: '2026-08-15T10:00:00.000Z',
		cluster: {
			id: 'pragmatic-localists',
			label: 'Pragmatic localists',
			summary:
				'Your responses align most closely with participants who favour practical local action and stronger public institutions.',
			participantCount: 126
		}
	};
	const statementCardInstanceId = 'statement-instance-7';
	const questionCardInstanceId = 'question-instance-8';
	const followUpCardInstanceId = 'follow-up-instance-9';
	const textCardInstanceId = 'text-instance-introduction';
	const signInCardInstanceId = 'sign-in-instance';
	const clusterCardInstanceId = 'cluster-result-instance-8';

	const statementState: ConversationVotingState = {
		status: 'active',
		conversation: summary,
		progress: { completed: 7, target: 8, available: 50 },
		clusterResult: unavailableResult,
		card: {
			kind: 'statement',
			cardInstanceId: statementCardInstanceId,
			statement: {
				text: 'The most effective way to counter misinformation is to strengthen media literacy in schools.',
				attribution: 'DemDis'
			},
			translation: {
				displayedLanguage: 'es',
				originalLanguage: 'en',
				languages: [
					{
						language: 'en',
						label: 'English (original)',
						text: 'The most effective way to counter misinformation is to strengthen media literacy in schools.'
					},
					{
						language: 'es',
						label: 'Español',
						text: 'La forma más eficaz de combatir la desinformación es reforzar la alfabetización mediática en las escuelas.'
					}
				]
			},
			activity: {
				liveParticipantCount: 24,
				asOf: '2026-08-15T10:00:00.000Z'
			}
		}
	};
	const questionState: ConversationVotingState = {
		status: 'active',
		conversation: summary,
		progress: { completed: 8, target: 8, available: 50 },
		clusterResult: processingResult,
		card: {
			kind: 'single-select',
			cardInstanceId: questionCardInstanceId,
			prompt: 'Which area best describes where you live?',
			required: false,
			options: [
				{ value: 'city', label: 'A large city' },
				{ value: 'town', label: 'A town or suburb' },
				{ value: 'rural', label: 'A village or rural area' },
				{ value: 'private', label: 'I prefer not to say' }
			]
		}
	};
	const followUpState: ConversationVotingState = {
		status: 'active',
		conversation: summary,
		progress: { completed: 8, target: 8, available: 50 },
		clusterResult: processingResult,
		card: {
			kind: 'short-text',
			cardInstanceId: followUpCardInstanceId,
			prompt: 'What would make it easier to participate in local decisions?',
			label: 'Your suggestion',
			placeholder: 'Share a short idea',
			hint: 'This fixture makes the custom-card transition easy to inspect.',
			maxLength: 160,
			required: false
		}
	};
	const informationState: ConversationVotingState = {
		status: 'active',
		conversation: summary,
		progress: { completed: 0, target: 8, available: 50 },
		clusterResult: unavailableResult,
		card: {
			kind: 'text',
			cardInstanceId: textCardInstanceId,
			title: 'A quick introduction',
			body: 'You will respond to a small selection of statements. Afterward, we will show where your responses fit within the conversation.'
		}
	};
	const signInState: ConversationVotingState = {
		status: 'active',
		conversation: summary,
		progress: { completed: 3, target: 8, available: 50 },
		clusterResult: unavailableResult,
		card: {
			kind: 'sign-in',
			cardInstanceId: signInCardInstanceId,
			title: 'Keep your participation in one place',
			body: 'Sign in or create an account to connect future activity to your profile. Your public responses remain anonymous.'
		}
	};
	const clusterProcessingState: ConversationVotingState = {
		status: 'active',
		conversation: summary,
		progress: { completed: 8, target: 8, available: 50 },
		clusterResult: processingResult,
		card: {
			kind: 'cluster-result',
			cardInstanceId: clusterCardInstanceId,
			title: 'See where you fit in the conversation',
			body: 'We group participants by patterns in how they responded to the statements.'
		}
	};
	const clusterReadyState: ConversationVotingState = {
		...clusterProcessingState,
		clusterResult: readyResult
	};
	const completedState: ConversationVotingState = {
		status: 'completed',
		conversation: summary,
		progress: { completed: 8, target: 8, available: 50 },
		clusterResult: readyResult,
		reason: 'answered-all'
	};
	const rateLimitedState: ConversationVotingState = {
		status: 'interrupted',
		conversation: summary,
		progress: { completed: 4, target: 8, available: 50 },
		clusterResult: unavailableResult,
		interruption: {
			reason: 'rate-limited',
			title: 'Take a short break',
			message: 'You have submitted responses unusually quickly. Please wait before continuing.',
			retryAt: '2026-08-15T10:05:00.000Z',
			action: 'retry'
		}
	};
	const spamProtectionState: ConversationVotingState = {
		status: 'interrupted',
		conversation: summary,
		progress: { completed: 4, target: 8, available: 50 },
		clusterResult: unavailableResult,
		interruption: {
			reason: 'spam-protection',
			title: 'Voting temporarily paused',
			message:
				'We could not verify this voting activity. You can leave the conversation and return later.',
			action: 'exit'
		}
	};

	function initialState(): ConversationVotingState {
		if (scenarioState === 'information') return informationState;
		if (scenarioState === 'sign-in') return signInState;
		if (scenarioState === 'cluster-processing') return clusterProcessingState;
		if (scenarioState === 'cluster-ready') return clusterReadyState;
		if (scenarioState === 'completed') return completedState;
		if (scenarioState === 'rate-limited') return rateLimitedState;
		if (scenarioState === 'spam-protection') return spamProtectionState;
		return statementState;
	}

	let conversationState = $state(untrack(initialState));

	function submit(submission: CardSubmission): Promise<SubmitConversationCardResult> {
		if (submission.cardInstanceId === statementCardInstanceId) {
			return Promise.resolve({ state: questionState, disposition: 'accepted' });
		}
		if (submission.cardInstanceId === questionCardInstanceId) {
			return Promise.resolve({ state: followUpState, disposition: 'accepted' });
		}
		if (submission.cardInstanceId === followUpCardInstanceId) {
			return Promise.resolve({ state: clusterReadyState, disposition: 'accepted' });
		}
		if (
			submission.cardInstanceId === textCardInstanceId ||
			submission.cardInstanceId === signInCardInstanceId
		) {
			return Promise.resolve({ state: statementState, disposition: 'accepted' });
		}
		return Promise.resolve({ state: completedState, disposition: 'accepted' });
	}

	function refresh(): Promise<ConversationVotingState> {
		return Promise.resolve(statementState);
	}
</script>

<div
	class="flex h-full w-full items-start justify-center overflow-auto bg-muted p-4 sm:items-center sm:p-12"
>
	<ConversationVotingShell
		bind:state={conversationState}
		onsubmit={submit}
		onrefresh={refresh}
		onexit={() => {}}
	/>
</div>
