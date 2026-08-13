<script lang="ts">
	import { runtimeLabel } from './runtime';

	let { runtime }: { runtime: string } = $props();
</script>

<p>{runtimeLabel(runtime)}</p>
