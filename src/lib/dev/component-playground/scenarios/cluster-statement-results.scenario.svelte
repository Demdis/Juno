<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('cluster-statement-results');
</script>

<script lang="ts">
	import ClusterStatementResults from '$lib/components/voting/cluster-statement-results.svelte';
	import PreviewSection from '../preview-section.svelte';
	import type { ConversationClusterStatementResults } from '$lib/conversation-voting/contracts';

	let { state }: { state: string } = $props();

	const groups = [
		{ clusterId: 'A', label: 'Group A', percentage: 0.91 },
		{ clusterId: 'B', label: 'Group B', percentage: 0.84 },
		{ clusterId: 'C', label: 'Group C', percentage: 0.78 }
	];

	const results: ConversationClusterStatementResults = {
		resultId: 'result_1',
		voteVersion: 42,
		generatedAt: '2026-08-20T12:00:00.000Z',
		clusters: [
			{ id: 'A', label: 'Group A' },
			{ id: 'B', label: 'Group B' },
			{ id: 'C', label: 'Group C' }
		],
		consensusStatements: [
			{
				statementId: 's1',
				text: 'Public transport should be the first investment, not extra road lanes.',
				originalLanguage: 'en',
				translations: [
					{
						language: 'sk',
						text: 'Verejná doprava by mala byť prvou investíciou, nie ďalšie jazdné pruhy.'
					}
				],
				meanAgreementPercentage: 0.84,
				consensusPoints: 21,
				groups
			},
			{
				statementId: 's2',
				text: 'Local shops matter more than another shopping center on the edge of town.',
				meanAgreementPercentage: 0.79,
				consensusPoints: 18,
				groups: [
					{ clusterId: 'A', label: 'Group A', percentage: 0.81 },
					{ clusterId: 'B', label: 'Group B', percentage: 0.77 },
					{ clusterId: 'C', label: 'Group C', percentage: 0.8 }
				]
			},
			{
				statementId: 's3',
				text: 'New housing should stay close to schools and everyday services.',
				meanAgreementPercentage: 0.74,
				consensusPoints: 15,
				groups: [
					{ clusterId: 'A', label: 'Group A', percentage: 0.7 },
					{ clusterId: 'B', label: 'Group B', percentage: 0.76 },
					{ clusterId: 'C', label: 'Group C', percentage: 0.75 }
				]
			}
		],
		groups: [
			{
				clusterId: 'A',
				label: 'Group A',
				statements: [
					{
						statementId: 's4',
						text: 'We should reduce car traffic in the city center, even if trips take longer.',
						agreementPercentage: 0.88,
						agreementCoefficient: 1.4,
						disagreementCoefficient: 0.2,
						groups: [
							{ clusterId: 'A', label: 'Group A', percentage: 0.88 },
							{ clusterId: 'B', label: 'Group B', percentage: 0.31 },
							{ clusterId: 'C', label: 'Group C', percentage: 0.42 }
						]
					}
				]
			},
			{
				clusterId: 'B',
				label: 'Group B',
				statements: [
					{
						statementId: 's5',
						text: 'Parking near the center is already too scarce to take more of it away.',
						agreementPercentage: 0.18,
						agreementCoefficient: 0.2,
						disagreementCoefficient: 1.6,
						groups: [
							{ clusterId: 'A', label: 'Group A', percentage: 0 },
							{ clusterId: 'B', label: 'Group B', percentage: 0.18 },
							{ clusterId: 'C', label: 'Group C', percentage: 0.47 }
						]
					}
				]
			},
			{
				clusterId: 'C',
				label: 'Group C',
				statements: [
					{
						statementId: 's6',
						text: 'Bike lanes are useful only if they connect neighborhoods, not just the center.',
						agreementPercentage: 0.81,
						agreementCoefficient: 1.1,
						disagreementCoefficient: 0.3,
						groups: [
							{ clusterId: 'A', label: 'Group A', percentage: 0.55 },
							{ clusterId: 'B', label: 'Group B', percentage: 0.44 },
							{ clusterId: 'C', label: 'Group C', percentage: 0.81 }
						]
					}
				]
			}
		]
	};

	const shown = $derived({
		...results,
		groups:
			state === 'empty-group'
				? results.groups.map((group) =>
						group.clusterId === 'B' ? { ...group, statements: [] } : group
					)
				: results.groups
	});
	const myClusterId = $derived(
		state === 'consensus'
			? null
			: state === 'group-b' || state === 'empty-group' || state === 'voting-page'
				? 'B'
				: 'A'
	);
</script>

<PreviewSection id="statements">
	<div class="mx-auto w-full p-6" class:max-w-[640px]={state !== 'voting-page'}>
		{#key state}
			<ClusterStatementResults
				results={shown}
				clusters={results.clusters}
				{myClusterId}
				selectedLanguage="sk"
				report={{ organizationSlug: 'demo', conversationSlug: 'preview' }}
				layout={state === 'voting-page' ? 'list' : 'carousel'}
			/>
		{/key}
	</div>
</PreviewSection>
