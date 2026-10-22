<script lang="ts">
	import ExploratoryAnalysisRun from '../../_components/ExploratoryAnalysisRun.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

{#key data.run.id}
	<ExploratoryAnalysisRun {data} {form} />
{/key}
