<script lang="ts">
	import { untrack } from 'svelte';
	import type { RecoverableLiveQuery } from './recovery';
	import { maintainLiveQuery } from './maintain.svelte';

	let { query }: { query: RecoverableLiveQuery } = $props();
	maintainLiveQuery(untrack(() => query));
</script>
