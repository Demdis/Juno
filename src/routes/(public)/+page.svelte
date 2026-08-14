<script lang="ts">
	import { RuntimeBadge } from '#lib';
	import { Button } from '$lib/components/ui/button';
	import { getRuntimeStatus } from './status.remote';

	const status = getRuntimeStatus();
</script>

<svelte:head>
	<title>Juno</title>
</svelte:head>

<main>
	<h1>{(await status).application}</h1>
	<p>Participant voting platform foundation.</p>
	<RuntimeBadge runtime={(await status).runtime} />
	<p>Remote functions: {(await status).remoteFunctions ? 'enabled' : 'disabled'}</p>
	<Button>UI ready</Button>
</main>
