<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'report-cluster-analysis',
		title: 'Report cluster analysis',
		group: 'Public report',
		description: 'Public map, defining group statements, convergence, and shared ground.',
		states: [
			{ id: 'four-groups', label: 'Four groups' },
			{ id: 'empty-group', label: 'Empty group' },
			{ id: 'skip-defined-group', label: 'Skip-defined group' },
			{ id: 'three-groups', label: 'Three groups' },
			{ id: 'two-consensus', label: 'Two consensus' },
			{ id: 'one-consensus', label: 'One consensus' }
		]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import ReportClusterAnalysis from '$lib/components/public-report/report-cluster-analysis.svelte';
	import { publicReportFixture } from '../fixtures/public-report';

	let { state }: { state: string } = $props();

	const report = $derived.by(() => {
		const consensusLimit =
			state === 'one-consensus' ? 1 : state === 'two-consensus' ? 2 : undefined;
		const withConsensusLimit = (source: typeof publicReportFixture) =>
			consensusLimit === undefined
				? source
				: {
						...source,
						statementResults: {
							...source.statementResults,
							consensusStatements: source.statementResults.consensusStatements.slice(
								0,
								consensusLimit
							)
						}
					};

		if (state === 'empty-group') {
			return {
				...publicReportFixture,
				statementResults: {
					...publicReportFixture.statementResults,
					groups: publicReportFixture.statementResults.groups.map((group, index) =>
						index === 0 ? { ...group, statements: [] } : group
					)
				}
			};
		}

		if (state === 'skip-defined-group') {
			return {
				...publicReportFixture,
				statementResults: {
					...publicReportFixture.statementResults,
					groups: publicReportFixture.statementResults.groups.map((group, index) =>
						index !== 0
							? group
							: {
									...group,
									statements: group.statements.slice(0, 1).map((statement) => ({
										...statement,
										skipPercentage: 0.5,
										agreementCoefficient: 0,
										disagreementCoefficient: 0,
										skipCoefficient: 0.25,
										groups: statement.groups.map((stat, statIndex) => ({
											...stat,
											skipPercentage: statIndex === 0 ? 0.5 : 0
										}))
									}))
								}
					)
				}
			};
		}

		if (state !== 'three-groups') return withConsensusLimit(publicReportFixture);

		const clusters = publicReportFixture.clusters.slice(0, 3);
		const clusterIds = new Set(clusters.map((cluster) => cluster.id));
		return {
			...publicReportFixture,
			summary: { ...publicReportFixture.summary, clusterCount: 3 },
			clusters,
			statementResults: {
				...publicReportFixture.statementResults,
				clusters: publicReportFixture.statementResults.clusters.filter((cluster) =>
					clusterIds.has(cluster.id)
				),
				consensusStatements: publicReportFixture.statementResults.consensusStatements.map(
					(statement) => ({
						...statement,
						groups: statement.groups.filter((group) => clusterIds.has(group.clusterId))
					})
				),
				groups: publicReportFixture.statementResults.groups
					.filter((group) => clusterIds.has(group.clusterId))
					.map((group) => ({
						...group,
						statements: group.statements.map((statement) => ({
							...statement,
							groups: statement.groups.filter((stat) => clusterIds.has(stat.clusterId))
						}))
					}))
			}
		};
	});
</script>

<div class="h-full overflow-auto bg-background p-5">
	<div
		class="mx-auto max-w-5xl overflow-hidden rounded-[28px] border border-border bg-card shadow-sm"
	>
		<ReportClusterAnalysis {report} />
	</div>
</div>
