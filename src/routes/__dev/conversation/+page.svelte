<script lang="ts">
	import { untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { ConversationVotingShell } from '$lib/components/voting';
	import { Button } from '$lib/components/ui/button';
	import type {
		CardSubmission,
		ConversationVotingState,
		SubmitConversationCardResult
	} from '$lib/conversation-voting/contracts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const eligibleStatements = untrack(() => data.statements.slice(0, data.initialVoteTarget));
	const answeredStatementIds = new SvelteSet(
		untrack(() => data.votes.map((vote) => vote.statementId))
	);
	let clusterResultAcknowledged = false;

	function progress() {
		return {
			completed: eligibleStatements.filter((statement) => answeredStatementIds.has(statement.id))
				.length,
			target: data.initialVoteTarget,
			available: data.statements.length
		};
	}

	function buildState(): ConversationVotingState {
		const conversation = { id: data.conversation.id, title: data.conversation.title };
		const nextStatement = eligibleStatements.find(
			(statement) => !answeredStatementIds.has(statement.id)
		);

		if (nextStatement) {
			return {
				status: 'active',
				conversation,
				progress: progress(),
				clusterResult: { status: 'unavailable' },
				card: {
					kind: 'statement',
					cardInstanceId: nextStatement.id,
					statement: {
						text: nextStatement.body,
						attribution: 'A community participant',
						metadata:
							nextStatement.position === null
								? 'Selected statement'
								: `Statement ${nextStatement.position + 1}`
					},
					activity: {
						liveParticipantCount: data.activeParticipantCount,
						asOf: data.activeParticipantAsOf
					}
				}
			};
		}

		if (!clusterResultAcknowledged) {
			return {
				status: 'active',
				conversation,
				progress: progress(),
				clusterResult: {
					status: 'unavailable',
					message: 'Clustering is not connected to this development conversation yet.'
				},
				card: {
					kind: 'cluster-result',
					cardInstanceId: 'development_cluster_result',
					title: 'See where you fit in the conversation',
					body: 'This card will show your opinion group when the clustering pipeline publishes a result.'
				}
			};
		}

		return {
			status: 'completed',
			conversation,
			progress: progress(),
			clusterResult: { status: 'unavailable' },
			reason: 'answered-all'
		};
	}

	let conversationState = $state(untrack(buildState));
	let resetting = $state(false);

	async function submit(submission: CardSubmission): Promise<SubmitConversationCardResult> {
		if (submission.answer.kind === 'cluster-result') {
			clusterResultAcknowledged = true;
			return { state: buildState(), disposition: 'accepted' };
		}
		if (submission.answer.kind !== 'statement') {
			throw new Error('The development conversation expected a statement vote.');
		}

		const response = await fetch('/__dev/conversation/vote', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(submission)
		});
		if (!response.ok) throw new Error('The development vote could not be submitted.');

		const result: unknown = await response.json();
		const replayed =
			typeof result === 'object' &&
			result !== null &&
			'disposition' in result &&
			result.disposition === 'replayed';
		answeredStatementIds.add(submission.cardInstanceId);
		return {
			state: buildState(),
			disposition: replayed ? 'replayed' : 'accepted'
		};
	}

	async function resetConversation() {
		if (resetting) return;
		resetting = true;
		try {
			const response = await fetch('/__dev/conversation/reset', { method: 'POST' });
			if (!response.ok) throw new Error('Reset failed');
			location.reload();
		} finally {
			resetting = false;
		}
	}
</script>

<svelte:head>
	<title>{data.conversation.title} · Development conversation · Juno</title>
	<meta
		name="description"
		content="Development-only database-backed preview of the Juno voting conversation."
	/>
</svelte:head>

<div class="min-h-screen bg-[#f7f7f5] text-foreground">
	<header class="border-b border-border/70 bg-background/90">
		<div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
			<div class="flex min-w-0 items-center gap-3">
				<div
					class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f2cb05] text-lg font-black text-black"
				>
					J
				</div>
				<div class="min-w-0">
					<p class="truncate text-sm font-bold">{data.organization.name}</p>
					<p class="truncate text-xs text-muted-foreground">Development conversation</p>
				</div>
			</div>
			<Button variant="outline" size="sm" disabled={resetting} onclick={resetConversation}>
				{resetting ? 'Resetting…' : 'Start again'}
			</Button>
		</div>
	</header>

	<main class="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-10 sm:px-8 sm:py-16">
		<div class="mb-8 w-full max-w-[600px] text-center">
			<p class="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
				Live development fixture
			</p>
			<h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
				{data.conversation.title}
			</h1>
			{#if data.conversation.description}
				<p class="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
					{data.conversation.description}
				</p>
			{/if}
		</div>

		<ConversationVotingShell bind:state={conversationState} onsubmit={submit} />

		<p class="mt-10 text-center text-xs leading-5 text-muted-foreground">
			Votes on this page are written to your local organization D1 database.<br />
			The card order is fixed and intended only for development.
		</p>
	</main>
</div>
